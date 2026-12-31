using System.Threading.Tasks;
using ERP.Domain.Entities;

namespace ERP.Application.Interfaces;

public interface IAuthService
{
    AppUser? CurrentUser { get; }
    Task<(bool Success, string? ErrorMessage)> LoginAsync(string username, string password);
    void Logout();
}
