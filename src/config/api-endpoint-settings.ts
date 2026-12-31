export const environment = {
    production: false,
    useMockApi: false, // true: sample data in the browser instead of the server, to try the pages without one (ng serve only).
    // Start the server with "dotnet run" in GymManagmentAPI.
    endPointUrl: "http://localhost:5296/",//"https://demos.innovgrc.com/SamikshaWebAPI/",
    siteUrl: "", // The address of the live site, e.g. "https://yourdomain.com". Google gets it as the only right one. Empty: the address in use.
    localHostUrl: "http://localhost:4205",
    EncryptKey: '1203199320052021',
    EncryptIV: '1203199320052021'
};