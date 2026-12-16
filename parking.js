
const PARKING_LOCATIONS = {
    mall: { name: "Shopping Mall", totalSlots: 30, prefix: "M" },
    hospital: { name: "Hospital", totalSlots: 25, prefix: "H" },
    university: { name: "University", totalSlots: 40, prefix: "U" }
};

function createParkingSlots(location) {
    return Array.from({ length: location.totalSlots }, (_, index) => ({
        id: `${location.prefix}${index + 1}`,
        status: index < 5 ? "occupied" : index < 8 ? "reserved" : "available"
    }));
}

let parkingLocations = JSON.parse(
    localStorage.getItem("parkSmartLocations") || "null"
);

if (!parkingLocations) {
    const oldSlots = JSON.parse(localStorage.getItem("parkSmartSlots") || "null");
    parkingLocations = {};

    Object.keys(PARKING_LOCATIONS).forEach(locationId => {
        parkingLocations[locationId] =
            locationId === "mall" && oldSlots
                ? oldSlots
                : createParkingSlots(PARKING_LOCATIONS[locationId]);
    });
}

Object.keys(PARKING_LOCATIONS).forEach(locationId => {
    if (!Array.isArray(parkingLocations[locationId])) {
        parkingLocations[locationId] = createParkingSlots(PARKING_LOCATIONS[locationId]);
    }

    const config = PARKING_LOCATIONS[locationId];
    const slots = parkingLocations[locationId];

    for (let i = slots.length; i < config.totalSlots; i++) {
        slots.push({
            id: `${config.prefix}${i + 1}`,
            status: "available"
        });
    }
});

let currentLocation =
    localStorage.getItem("parkSmartCurrentLocation") || "mall";

if (!PARKING_LOCATIONS[currentLocation]) currentLocation = "mall";

let parkingSlots = parkingLocations[currentLocation];

function saveParkingData() {
    parkingLocations[currentLocation] = parkingSlots;

    localStorage.setItem("parkSmartLocations", JSON.stringify(parkingLocations));
    localStorage.setItem("parkSmartSlots", JSON.stringify(parkingSlots));
}

function selectParkingLocation(locationId) {
    if (!PARKING_LOCATIONS[locationId]) return;

    currentLocation = locationId;
    parkingSlots = parkingLocations[locationId];

    localStorage.setItem("parkSmartCurrentLocation", locationId);

    saveParkingData();
    renderParkingSlots();
}

function renderParkingSlots() {
    const grid = document.getElementById("parkingGrid");
    if (!grid) return;

    grid.innerHTML = "";

    const locationName = document.getElementById("selectedLocationName");
    if (locationName) {
        locationName.textContent = PARKING_LOCATIONS[currentLocation].name;
    }

    parkingSlots.forEach(slot => {
        const div = document.createElement("div");
        div.className = `slot ${slot.status}`;

        const number = document.createElement("div");
        number.className = "slot-number";
        number.textContent = slot.id;

        const status = document.createElement("small");
        status.className = "slot-status";
        status.textContent = slot.status.toUpperCase();

        div.append(number, status);

        if (slot.status === "available") {
            div.addEventListener("click", () => bookParkingSlot(slot.id));
            div.setAttribute("role", "button");
            div.setAttribute("tabindex", "0");
            div.setAttribute("aria-label", `Book available slot ${slot.id}`);
            div.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    bookParkingSlot(slot.id);
                }
            });
        }

        grid.appendChild(div);
    });

    updateStatistics();
}

function updateStatistics() {
    const counts = {
        totalSlots: parkingSlots.length,
        availableSlots: parkingSlots.filter(slot => slot.status === "available").length,
        occupiedSlots: parkingSlots.filter(slot => slot.status === "occupied").length,
        reservedSlots: parkingSlots.filter(slot => slot.status === "reserved").length
    };

    Object.entries(counts).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    });
}

saveParkingData();
renderParkingSlots();
