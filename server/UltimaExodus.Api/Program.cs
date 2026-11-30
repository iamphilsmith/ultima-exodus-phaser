using Microsoft.EntityFrameworkCore;
using UltimaExodus.Api.Configuration;
using UltimaExodus.Api.Endpoints;
using UltimaExodus.Data.Persistence;

var builder = WebApplication.CreateBuilder(args);
builder.AddUltimaExodusServices();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<UltimaExodusDbContext>();
    dbContext.Database.Migrate();
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseCors("AngularDev");
    app.MapOpenApi();
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.MapGameDataEndpoints();
app.MapRosterEndpoints();
app.MapGameEndpoints();

app.Run();