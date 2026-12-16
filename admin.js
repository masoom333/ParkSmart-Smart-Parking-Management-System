
let adminCurrentLocation =
    localStorage.getItem("parkSmartAdminLocation") || "mall";

function getAdminLocations() {
    return JSON.parse(localStorage.getItem("parkSmartLocations") || "{}");
}

function saveAdminLocations(locations) {
    localStorage.setItem("parkSmartLocations", JSON.stringify(locations));
}

function getAdminBookings() {
    return JSON.parse(localStorage.getItem("parkSmartBookings") || "{}");
}

function saveAdminBookings(bookings) {
    localStorage.setItem("parkSmartBookings", JSON.stringify(bookings));
}

function getAdminSlots() {
    const locations = getAdminLocations();
    return locations[adminCurrentLocation] || [];
}

let adminSlots = getAdminSlots();

function saveAdminData() {
    const locations = getAdminLocations();
    locations[adminCurrentLocation] = adminSlots;
    saveAdminLocations(locations);
    localStorage.setItem("parkSmartSlots", JSON.stringify(adminSlots));
}

function changeAdminLocation(locationId) {
    if (!PARKING_LOCATIONS[locationId]) return;

    saveAdminData();

    adminCurrentLocation = locationId;
    localStorage.setItem("parkSmartAdminLocation", locationId);

    adminSlots = getAdminSlots();

    renderAdminSlots();
    renderAdminBooking();
}

function updateAdminStats() {
    const stats = {
        adminTotal: adminSlots.length,
        adminAvailable: adminSlots.filter(slot => slot.status === "available").length,
        adminOccupied: adminSlots.filter(slot => slot.status === "occupied").length,
        adminReserved: adminSlots.filter(slot => slot.status === "reserved").length
    };

    Object.entries(stats).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    });

    const locationName = document.getElementById("adminLocationName");
    if (locationName) {
        locationName.textContent = PARKING_LOCATIONS[adminCurrentLocation].name;
    }

    const selector = document.getElementById("adminLocationSelect");
    if (selector) selector.value = adminCurrentLocation;
}

function renderAdminSlots() {
    const list = document.getElementById("adminSlotList");
    if (!list) return;

    list.innerHTML = "";

    adminSlots.forEach(slot => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td><strong>${slot.id}</strong></td>
            <td>
                <span class="status-label ${slot.status}">
                    ${slot.status.toUpperCase()}
                </span>
            </td>
            <td>
                <select id="status-${slot.id}">
                    <option value="available" ${slot.status === "available" ? "selected" : ""}>Available</option>
                    <option value="occupied" ${slot.status === "occupied" ? "selected" : ""}>Occupied</option>
                    <option value="reserved" ${slot.status === "reserved" ? "selected" : ""}>Reserved</option>
                </select>
            </td>
            <td>
                <button class="update-btn" data-slot="${slot.id}">Update</button>
            </td>
        `;

        list.appendChild(row);
    });

    list.querySelectorAll(".update-btn").forEach(button => {
        button.addEventListener("click", () => updateSlotStatus(button.dataset.slot));
    });

    updateAdminStats();
}

function findBookingBySlot(locationId, slotId) {
    const allBookings = getAdminBookings();

    for (const [userId, userBookings] of Object.entries(allBookings)) {
        if (!userBookings || typeof userBookings !== "object") continue;

        const booking = userBookings[locationId];

        if (
            booking &&
            booking.slotId === slotId &&
            booking.status === "Confirmed"
        ) {
            return { userId, booking };
        }
    }

    return null;
}

function updateSlotStatus(slotId) {
    const slot = adminSlots.find(item => item.id === slotId);
    if (!slot) return;

    const statusSelect = document.getElementById(`status-${slotId}`);
    if (!statusSelect) return;

    const newStatus = statusSelect.value;
    const allBookings = getAdminBookings();

    const bookingResult = findBookingBySlot(adminCurrentLocation, slotId);

    if (bookingResult && newStatus !== "reserved") {
        if (!confirm("Changing this status will release its active booking. Continue?")) {
            renderAdminSlots();
            return;
        }

        const { userId } = bookingResult;
        delete allBookings[userId][adminCurrentLocation];

        if (Object.keys(allBookings[userId]).length === 0) {
            delete allBookings[userId];
        }

        saveAdminBookings(allBookings);
    }

    slot.status = newStatus;

    saveAdminData();
    renderAdminSlots();
    renderAdminBooking();

    alert(`${slotId} updated to ${newStatus}!`);
}

function renderAdminBooking() {
    const container = document.getElementById("adminBooking");
    if (!container) return;

    const allBookings = getAdminBookings();
    const activeBookings = [];

    Object.entries(allBookings).forEach(([userId, userBookings]) => {
        if (!userBookings || typeof userBookings !== "object") return;

        Object.entries(userBookings).forEach(([locationId, booking]) => {
            if (booking && booking.status === "Confirmed") {
                activeBookings.push({ userId, locationId, booking });
            }
        });
    });

    if (activeBookings.length === 0) {
        container.innerHTML = `
            <div class="booking-empty">
                <div class="booking-empty-icon">📋</div>
                <h3>No Active Bookings</h3>
                <p>Confirmed customer reservations will appear here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = activeBookings.map(({ userId, locationId, booking }) => `
        <div class="admin-booking-card">
            <div class="admin-booking-top">
                <h3>Booking Information</h3>
                <span class="booking-status confirmed-status">CONFIRMED</span>
            </div>
            <div class="booking-info-grid">
                <div class="booking-info-item">
                    <span>Customer</span>
                    <strong>${booking.userName || "Unknown"}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Location</span>
                    <strong>${PARKING_LOCATIONS[locationId]?.name || locationId}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Booking ID</span>
                    <strong>${booking.id}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Parking Slot</span>
                    <strong>${booking.slotId}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Date</span>
                    <strong>${booking.date}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Time</span>
                    <strong>${booking.time}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Payment</span>
                    <strong>${booking.paymentStatus || "Unknown"}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Amount</span>
                    <strong>Rs. ${booking.amount || 100}</strong>
                </div>
            </div>
        </div>
    `).join("");
}

function resetParkingDemo() {
    if (!confirm("Reset all parking demo data?")) return;

    const locations = {};

    Object.entries(PARKING_LOCATIONS).forEach(([locationId, config]) => {
        locations[locationId] = Array.from({ length: config.totalSlots }, (_, index) => ({
            id: `${config.prefix}${index + 1}`,
            status: index < 5 ? "occupied" : index < 8 ? "reserved" : "available"
        }));
    });

    localStorage.setItem("parkSmartLocations", JSON.stringify(locations));
    localStorage.removeItem("parkSmartSlots");
    localStorage.removeItem("parkSmartBookings");
    localStorage.removeItem("parkSmartBooking");

    adminSlots = locations[adminCurrentLocation];

    renderAdminSlots();
    renderAdminBooking();

    alert("All parking locations have been reset!");
}

const resetButton = document.getElementById("resetParking");

if (resetButton) {
    resetButton.addEventListener("click", resetParkingDemo);
}

const locationSelector = document.getElementById("adminLocationSelect");

if (locationSelector) {
    locationSelector.addEventListener("change", () => {
        changeAdminLocation(locationSelector.value);
    });
}

const verifyButton = document.getElementById("verifyBookingBtn");

if (verifyButton) {
    verifyButton.addEventListener("click", () => {
        const input = document.getElementById("verifyBookingId");
        const result = document.getElementById("verificationResult");
        const enteredId = input ? input.value.trim() : "";

        if (!enteredId) {
            result.innerHTML = `
                <div class="verify-error">
                    <h3>Booking ID Required</h3>
                    <p>Please enter a Booking ID.</p>
                </div>
            `;
            return;
        }

        const allBookings = getAdminBookings();
        let bookingResult = null;

        Object.entries(allBookings).forEach(([userId, userBookings]) => {
            if (!userBookings || typeof userBookings !== "object") return;

            Object.entries(userBookings).forEach(([locationId, booking]) => {
                if (
                    booking &&
                    booking.id === enteredId &&
                    booking.status === "Confirmed"
                ) {
                    bookingResult = { userId, locationId, booking };
                }
            });
        });

        if (bookingResult) {
            const { booking, locationId } = bookingResult;

            result.innerHTML = `
                <div class="verify-success">
                    <h3>✓ Booking Verified Successfully</h3>
                    <p><strong>Customer:</strong> ${booking.userName || "Unknown"}</p>
                    <p><strong>Booking ID:</strong> ${booking.id}</p>
                    <p><strong>Location:</strong> ${PARKING_LOCATIONS[locationId]?.name || locationId}</p>
                    <p><strong>Parking Slot:</strong> ${booking.slotId}</p>
                    <p><strong>Payment:</strong> ${booking.paymentStatus || "Unknown"}</p>
                    <p><strong>Status:</strong> ${booking.status}</p>
                </div>
            `;
        } else {
            result.innerHTML = `
                <div class="verify-error">
                    <h3>✕ Invalid Booking</h3>
                    <p>Booking ID not found or cancelled.</p>
                </div>
            `;
        }
    });
}

saveAdminData();
renderAdminSlots();
renderAdminBooking();
