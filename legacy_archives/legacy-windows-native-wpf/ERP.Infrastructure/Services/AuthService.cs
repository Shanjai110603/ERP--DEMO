using System;
using System.Threading.Tasks;
using ERP.Application.Interfaces;
using ERP.Domain.Entities;
using ERP.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ERP.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly IDbContextFactory<ErpDbContext> _dbFactory;
    public AppUser? CurrentUser { get; private set; }

    public AuthService(IDbContextFactory<ErpDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<(bool Success, string? ErrorMessage)> LoginAsync(string username, string password)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Username.ToLower() == username.Trim().ToLower());

        if (user == null || !user.IsActive)
        {
            return (false, "Invalid username or password.");
        }

        if (user.LockedUntil.HasValue && user.LockedUntil.Value > DateTime.UtcNow)
        {
            var remaining = Math.Ceiling((user.LockedUntil.Value - DateTime.UtcNow).TotalMinutes);
            return (false, $"Account is temporarily locked. Try again in {remaining} minutes.");
        }

        bool valid = BCrypt.Net.BCrypt.Verify(password, user.PasswordHash);
        if (!valid)
        {
            user.FailedAttempts++;
            if (user.FailedAttempts >= 5)
            {
                user.LockedUntil = DateTime.UtcNow.AddMinutes(15);
            }
            await db.SaveChangesAsync();
            return (false, "Invalid username or password.");
        }

        // Reset lockout
        user.FailedAttempts = 0;
        user.LockedUntil = null;
        user.LastLoginAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        CurrentUser = user;
        return (true, null);
    }

    public void Logout()
    {
        CurrentUser = null;
    }
}
