using UltimaExodus.Api.Contracts;
using UltimaExodus.Api.Services;
using UltimaExodus.Engine.Heroes;

namespace UltimaExodus.Api.Endpoints;

/// <summary>The roster of heroes, and the party formed from it.</summary>
public static class RosterEndpoints
{
    public static IEndpointRouteBuilder MapRosterEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("api/roster", async (RosterService roster) =>
            Results.Ok(await roster.GetRosterAsync()));

        app.MapPost("api/roster/create", async (CreateHeroRequest request, RosterService roster) =>
        {
            // JSON accepts a raw number for an enum, so check the values are real ones.
            if (!Enum.IsDefined(request.Sex)) return Results.BadRequest($"Unknown sex: {request.Sex}");
            if (!Enum.IsDefined(request.Race)) return Results.BadRequest($"Unknown race: {request.Race}");
            if (!Enum.IsDefined(request.Class)) return Results.BadRequest($"Unknown class: {request.Class}");

            var error = CreationRules.Validate(
                request.Name, request.Strength, request.Dexterity, request.Intelligence, request.Wisdom);
            if (error != CreationError.None)
            {
                return Results.BadRequest($"Invalid hero: {error}");
            }

            return Results.Ok(await roster.CreateHeroAsync(request));
        });

        app.MapPost("api/roster/terminate", async (TerminateHeroRequest request, RosterService roster) =>
        {
            if (request.Entry < 1 || request.Entry > HeroLimits.RosterSize)
            {
                return Results.BadRequest($"Entry must be between 1 and {HeroLimits.RosterSize}");
            }

            return Results.Ok(await roster.TerminateHeroAsync(request.Entry));
        });

        app.MapPost("api/party/form", async (FormPartyRequest request, RosterService roster) =>
        {
            var result = await roster.FormPartyAsync(request.Entries ?? []);

            // A wrong count or out-of-range entry is a malformed request, not a game outcome.
            return result.Status == FormResult.Invalid
                ? Results.BadRequest(
                    $"A party needs {HeroLimits.PartySize} roster entries between 1 and {HeroLimits.RosterSize}")
                : Results.Ok(result);
        });

        app.MapPost("api/party/disperse", async (RosterService roster) =>
            Results.Ok(await roster.DisperseAsync()));

        return app;
    }
}