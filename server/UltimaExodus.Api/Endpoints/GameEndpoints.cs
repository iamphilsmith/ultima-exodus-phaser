using UltimaExodus.Api.Contracts;
using UltimaExodus.Api.Services;

namespace UltimaExodus.Api.Endpoints;

/// <summary>Playing the game: the current state, and the party's actions.</summary>
public static class GameEndpoints
{
    public static IEndpointRouteBuilder MapGameEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("api/move", async (MoveRequest request, GameService game) =>
        {
            if (!Enum.IsDefined(request.Direction))
            {
                return Results.BadRequest($"Unknown direction: {request.Direction}");
            }

            var snapshot = await game.MoveAsync(request.Direction);
            return Results.Ok(snapshot);
        });

        app.MapPost("api/attack", async (AttackRequest request, GameService game) =>
        {
            if (!Enum.IsDefined(request.Direction))
            {
                return Results.BadRequest($"Unknown direction: {request.Direction}");
            }

            var snapshot = await game.AttackAsync(request.Direction);
            return Results.Ok(snapshot);
        });

        app.MapGet("api/state", async (GameService game) =>
            Results.Ok(await game.GetStateAsync()));

        app.MapPost("api/interact", async (GameService game) =>
            Results.Ok(await game.InteractAsync()));

        return app;
    }
}