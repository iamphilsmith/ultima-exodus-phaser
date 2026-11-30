import { InputService } from '../input/input-service'
import { InputDirection } from '../input/input-direction'
import { CompassDirection, GameStateSnapshot, LogEntry, GameService } from '../../services/game';
import { MapView } from '../views/map-view';
import { OverworldView } from '../views/overworld-view';
import { ConflictView } from '../views/conflict-view';
import { TileCatalogueService } from '../../services/tile-catalogue';
import { Hud } from '../hud/hud';
import { loadSpritesheetOnce } from '../hud/assets';
import { PendingAttack } from '../input/pending-attack';
import { MapCategory, MapData, MapService } from '../../services/map';

import Phaser from 'phaser';

// Overworld interpretation of the keys.
const OVERWORLD_COMPASS: Record<InputDirection, CompassDirection> = {
  [InputDirection.Up]: 'North',
  [InputDirection.Right]: 'East',
  [InputDirection.Down]: 'South',
  [InputDirection.Left]: 'West'
};

export class WorldScene extends Phaser.Scene {
  private readonly hud = new Hud(this);
  private inputService!: InputService;
  private requestInFlight = false;
  private mapView?: MapView;
  private pendingAttack = new PendingAttack();
  private serverLog: LogEntry[] = [];
  private localLog: LogEntry[] = []; // client-only prompts, dropped at the next snapshot

  constructor(
    private readonly gameService: GameService,
    private readonly mapService: MapService,
    private readonly tileCatalogue: TileCatalogueService

  ) {
    super('world');
  }



  preload(): void {
    loadSpritesheetOnce(this, 'chars', 'assets/sprites/charset.png');
    loadSpritesheetOnce(this, 'tiles', 'assets/sprites/shapes.png');
  }

  create(): void {
    // This scene is restarted when the player returns from party organisation, and a
    // restart reuses this same object: drop anything left over from last time.
    this.mapView = undefined;
    this.requestInFlight = false;

    this.hud.draw();
    this.pendingAttack = new PendingAttack();
    this.serverLog = [];
    this.localLog = [];

    this.inputService = new InputService(this);
    this.inputService.onMove((direction) => void this.handleMove(direction));
    this.inputService.onInteract(() => void this.handleInteract());
    this.inputService.onAttack(() => this.handleAttackKey());
    this.inputService.onCancel(() => this.handleCancel());
    void this.restoreState();
  }

  override update(): void {
    this.inputService.update();
  }

  private async restoreState(): Promise<void> {
    // Ignore keys until the saved state is on screen.
    this.requestInFlight = true;
    try {
      await this.applySnapshot(await this.gameService.getState());
    } catch (error) {
      console.error('Could not restore savedstate:', error);
    } finally {
      this.requestInFlight = false;
    }
  }

  /** Run a server call and put its snapshot on screen. One request at a time:
   *  overlapping calls would race on the server. */
  private async request(action: () => Promise<GameStateSnapshot>, failureMessage: string): Promise<void> {
    if (this.requestInFlight) return;
    this.requestInFlight = true;
    try {
      await this.applySnapshot(await action());
    } catch (error) {
      console.error(failureMessage, error);
    } finally {
      this.requestInFlight = false;
    }
  }

    private async handleMove(direction: InputDirection): Promise<void> {
    // If an attack is waiting for a direction, this key answers it instead of moving.
    if (this.pendingAttack.take()) {
      return this.request(
        () => this.gameService.attack(OVERWORLD_COMPASS[direction]),
        'Attack failed:'
      );
    }
    return this.request(() => this.gameService.move(OVERWORLD_COMPASS[direction]), 'Move failed:');
  }

  private handleInteract(): Promise<void> {
    if (this.pendingAttack.isWaiting) return Promise.resolve();
    return this.request(() => this.gameService.interact(), 'Interact failed:');
  }

  private handleAttackKey(): void {
    if (this.requestInFlight) return;
    if (this.pendingAttack.start()) {
      this.showLocalLine('Direction?');
    }
  }

  private handleCancel(): void {
    if (this.pendingAttack.cancel()) {
      this.showLocalLine('Attack cancelled');
    }
  }

  /** Show a client-only line after the server's log. The next snapshot replaces it. */
  private showLocalLine(text: string): void {
    this.localLog.push({ text });
    this.hud.showLog([...this.serverLog, ...this.localLog]);
  }

  /** Put a snapshot on screen: the viewport with fog, and the log panel. */
  private async applySnapshot(snapshot: GameStateSnapshot): Promise<void> {
    const [map] = await Promise.all([
      this.mapService.getMap(snapshot.position.category, snapshot.position.mapId),
      this.tileCatalogue.load(), // no-op after the first call
    ]);

    let view = this.mapView;
    if (view?.mapId !== map.mapId) {
      view?.destroy();
      view = this.createView(map);
      this.mapView = view;
    }
    view.render(snapshot.position);

    this.serverLog = snapshot.log;
    this.localLog = [];
    this.hud.showLog(snapshot.log);
    this.hud.showParty(snapshot.party);
  }

  /** A conflict map is a fixed grid; every other map scrolls around the party. */
  private createView(map: MapData): MapView {
    return map.category === MapCategory.Conflict
      ? new ConflictView(this, map)
      : new OverworldView(this, map, this.tileCatalogue);
  }
}