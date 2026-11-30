using Microsoft.EntityFrameworkCore;
using UltimaExodus.Api.Services;
using UltimaExodus.Data.Persistence;
using UltimaExodus.Engine.State;

namespace UltimaExodus.Api.Configuration;

public static class ServiceRegistration
{
    /// <summary>Register everything the API needs: OpenAPI, the database, the services and,
    /// in Development, CORS and the debug options.</summary>
    public static WebApplicationBuilder AddUltimaExodusServices(this WebApplicationBuilder builder)
    {
        // Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
        builder.Services.AddOpenApi();

        builder.Services.AddDbContext<UltimaExodusDbContext>(options =>
            options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection"))
        );

        builder.Services.AddSingleton<ActionLog>();
        builder.Services.AddScoped<GameService>();
        builder.Services.AddScoped<RosterService>();

        // Development only: the Angular dev server (4200) calls the API (5223) cross-origin.
        // The Debug section is only read in Development, so setting Debug__NoClip in a
        // production environment will have no effect.
        if (builder.Environment.IsDevelopment())
        {
            builder.Services.AddCors(options =>
            {
                options.AddPolicy("AngularDev", policy =>
                {
                    policy.SetIsOriginAllowed(origin =>
                        {
                            var host = new Uri(origin).Host;
                            return host == "localhost" || host.EndsWith(".app.github.dev");
                        })
                        .AllowAnyMethod()
                        .AllowAnyHeader();
                });
            });

            builder.Services.Configure<DebugOptions>(builder.Configuration.GetSection("Debug"));
        }

        return builder;
    }
}