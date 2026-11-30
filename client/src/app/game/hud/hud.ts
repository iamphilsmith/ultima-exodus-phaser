import Phaser from 'phaser';
import { LogEntry, PartyStatus } from '../../services/game';
import { logRows } from './log-rows';
import { partyRows } from './party-rows';
import {
  BORDER,
  CANVAS_W,
  CANVAS_H,
  CHAR_H,
  CHAR_W,
  MAP_X,
  MAP_PX,
  PANEL_X,
  PARTY_H,
  LOG_Y,
  LOG_ROWS,
  EGA_BLUE,
  EGA_CYAN,
  EGA_WHITE,
  CHAR_ARROW_RIGHT,
  PANEL_W_CHARS
} from './shell-layout';
import { charFrame, writeText } from './bitmap-text';

/**
 * The frame around the map and the party and log panels beside it.
 * draw() builds it, and showParty() and showLog() update the panels.
 *
 * The scene object is reused when the scene restarts, so create the Hud once and call
 * draw() from create(). The log text is kept across a restart: draw() shows the last
 * log again until the next snapshot replaces it.
 */
export class Hud {
  private logLines: Phaser.GameObjects.Image[][] = [];
  private logMessages: string[] = ['', '', '', '', '', '', ''];
  private partyObjects: Phaser.GameObjects.GameObject[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  /** Draw the whole HUD. A scene restart destroys the old objects, so call this each time. */
  draw(): void {
    this.partyObjects = [];

    this.drawBorder();
    this.drawMoonPhase();
    this.drawWindDirection();
    this.drawPartyPanelFooter();
    this.drawLogPanel();
    this.refreshLog();
  }

  /** Draw the party panel from the server's snapshot, replacing whatever was there. */
  showParty(party: PartyStatus): void {
    this.partyObjects.forEach(object => object.destroy());
    this.partyObjects = [];

    const sectionH = CHAR_H * 4;
    party.members.slice(0, PARTY_H / sectionH).forEach((member, i) => {
      const baseY = i * sectionH;
      const rows = partyRows(member);

      const bar = this.scene.add.graphics().setDepth(30);
      bar.fillStyle(EGA_BLUE);
      bar.fillRect(PANEL_X, baseY, CHAR_W * PANEL_W_CHARS, CHAR_H);
      this.partyObjects.push(bar);

      this.partyObjects.push(
        ...writeText(this.scene, rows.header, PANEL_X + rows.headerColumn * CHAR_W, baseY, EGA_CYAN),
        ...writeText(this.scene, rows.name, PANEL_X, baseY + CHAR_H, EGA_WHITE),
        ...writeText(this.scene, rows.stats, PANEL_X, baseY + CHAR_H * 2, EGA_CYAN),
        ...writeText(this.scene, rows.vitals, PANEL_X, baseY + CHAR_H * 3, EGA_CYAN),
      );
    });
  }

  /** Show the server's log: the newest LOG_ROWS entries, newest on the bottom row. */
  showLog(entries: LogEntry[]): void {
    this.logMessages = logRows(entries, LOG_ROWS);
    this.refreshLog();
  }

  private drawBorder(): void {
    const g = this.scene.add.graphics();
    g.setDepth(2);
    g.fillStyle(EGA_BLUE);
    g.fillRect(0, 0, BORDER, CANVAS_H);
    g.fillRect(CANVAS_W - BORDER, 0, BORDER, (CHAR_H * 4) * 4 + BORDER);
    g.fillRect(0, 0, MAP_X + MAP_PX + BORDER, BORDER);
    g.fillRect(0, CANVAS_H - BORDER, MAP_X + MAP_PX + BORDER, BORDER);
    g.fillRect(MAP_X + MAP_PX, 0, BORDER, CANVAS_H);
  }

  private drawMoonPhase(): void {
    const text = '\x10(0)(1)\x11';
    const mapCentreX = MAP_X + Math.floor(MAP_PX / 2);
    const startX = mapCentreX - Math.floor(text.length * CHAR_W) / 2;
    writeText(this.scene, text, startX, 0, EGA_CYAN);
  }

  private drawWindDirection(): void {
    const text = '\x10South Wind\x11';
    const mapCentreX = MAP_X + Math.floor(MAP_PX / 2);
    const startX = mapCentreX - Math.floor(text.length * CHAR_W) / 2;
    writeText(this.scene, text, startX, CANVAS_H - CHAR_H, EGA_CYAN);
  }

  /** The fixed blue bar under the party panel. The members are drawn by showParty(). */
  private drawPartyPanelFooter(): void {
    const g = this.scene.add.graphics().setDepth(30);
    g.fillStyle(EGA_BLUE);
    g.fillRect(PANEL_X, PARTY_H, CHAR_W * PANEL_W_CHARS, BORDER);
  }

  private drawLogPanel(): void {
    for (let row = 0; row < LOG_ROWS; row++) {
      this.logLines[row] = [];
      for (let col = 0; col < PANEL_W_CHARS; col++) {
        const img = this.scene.add.image(
          PANEL_X + col * CHAR_W,
          LOG_Y + row * CHAR_H,
          'chars',
          0
        );
        img.setOrigin(0, 0);
        img.setDisplaySize(CHAR_W, CHAR_H);
        img.setDepth(31);
        img.setTint(EGA_CYAN);
        img.setVisible(false);
        this.logLines[row][col] = img;
      }
    }
  }

  private refreshLog(): void {
    this.logMessages.forEach((msg, row) => {
      const line = this.logLines[row];
      if (!line) return;
      line[0].setFrame(CHAR_ARROW_RIGHT);
      line[0].setVisible(true);
      for (let col = 1; col < PANEL_W_CHARS; col++) {
        const ch = msg[col - 1];
        if (ch) {
          line[col].setFrame(charFrame(ch));
          line[col].setVisible(true);
        } else {
          line[col].setVisible(false);
        }
      }
    });
  }
}