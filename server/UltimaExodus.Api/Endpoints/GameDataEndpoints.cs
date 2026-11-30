using UltimaExodus.Data.Maps;
using UltimaExodus.Engine.Heroes;
using UltimaExodus.Engine.Maps;
using UltimaExodus.Engine.Terrain;

namespace UltimaExodus.Api.Endpoints;

/// <summary>Read-only reference data: the maps, the tile rules and the hero creation options.</summary>
public static class GameDataEndpoints
{
    public static IEndpointRouteBuilder MapGameDataEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("api/maps/{category}/{mapId}", (string category, string mapId) =>
        {
            if (!Enum.TryParse<MapCategory>(category, ignoreCase: true, out var parsedCategory))
            {
                return Results.BadRequest($"Unknown map category: {category}");
            }

            try
            {
                var mapData = MapSourceLoader.LoadMap(parsedCategory, mapId);
                return Results.Ok(mapData);
            }
            catch (FileNotFoundException)
            {
                return Results.NotFound($"Map not found: {mapId}");
            }
        });

        app.MapGet("api/tiles", () => TileCatalogue.GetSnapshot());

        app.MapGet("api/hero-options", () => HeroOptions.GetSnapshot());

        return app;
    }
}