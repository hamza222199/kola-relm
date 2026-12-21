// Point the client to the server; default is for development mode
const API_BASE = window.location.origin;

window.config = {
	assetsUrl: `${API_BASE}/asset`,
	fontsUrl: "https://fonts.bunny.net/css",
	logoUrl: "/logo.png",
	langDefault: "en",
	server: `${API_BASE}`,
	home: "https://www.relm.us",
};
