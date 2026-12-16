
const PARKING_FEE = 100;
let pendingPayment = null;

function getCurrentParkingUser() {
    return JSON.parse(localStorage.getItem("parkSmartCurrentUser") || "null");
}

function getSavedBookings() {
    return JSON.parse(localStorage.getItem("parkSmartBookings") || "{}");
}

function saveBookings(bookings) {
    localStorage.setItem("parkSmartBookings", JSON.stringify(bookings));
}

function getMyBookings() {
    const user = getCurrentParkingUser();
    if (!user || user.role !== "user") return {};
    return getSavedBookings()[user.id] || {};
}

function saveMyBookings(myBookings) {
    const user = getCurrentParkingUser();
    if (!user || user.role !== "user") return;

    const allBookings = getSavedBookings();
    allBookings[user.id] = myBookings;
    saveBookings(allBookings);
}

function getActiveBooking() {
    return Object.values(getMyBookings()).find(
        booking => booking.status === "Confirmed"
    ) || null;
}

function bookParkingSlot(slotId) {
    const user = getCurrentParkingUser();

    if (!user || user.role !== "user") {
        alert("Please login first!");
        return;
    }

    const slot = parkingSlots.find(item => item.id === slotId);

    if (!slot || slot.status !== "available") {
        alert("Parking slot is not available!");
        return;
    }

    const existingBooking = getActiveBooking();

    if (existingBooking) {
        alert(`You already have an active booking at ${existingBooking.locationName}!`);
        return;
    }

    if (pendingPayment) {
        alert("Please complete or cancel your pending payment first!");
        return;
    }

    if (!confirm(`Proceed to payment of Rs. ${PARKING_FEE}?`)) return;

    pendingPayment = {
        slotId,
        userId: user.id,
        amount: PARKING_FEE,
        locationId: currentLocation
    };

    showPaymentQR();
}

function showPaymentQR() {
    const container = document.getElementById("bookingDetails");
    if (!container || !pendingPayment) return;

    container.innerHTML = `
        <div class="booking-card payment-card">
            <div class="booking-card-top">
                <span class="booking-icon">💳</span>
                <span class="booking-status pending-status">PAYMENT PENDING</span>
            </div>
            <h3>Complete Your Parking Payment</h3>
            <div class="booking-amount">Rs. ${PARKING_FEE}</div>
            <div class="booking-info-grid">
                <div class="booking-info-item">
                    <span>Parking Slot</span>
                    <strong>${pendingPayment.slotId}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Location</span>
                    <strong>${PARKING_LOCATIONS[pendingPayment.locationId].name}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Payment Method</span>
                    <strong>Demo QR Payment</strong>
                </div>
                <div class="booking-info-item">
                    <span>Amount</span>
                    <strong>Rs. ${PARKING_FEE}</strong>
                </div>
            </div>
            <h3 class="qr-heading">Scan Payment QR</h3>
            <div id="paymentQRCode" class="booking-qr"></div>
            <p class="qr-note">Demo payment only. No real money is transferred.</p>
            <div class="booking-actions">
                <button class="payment-confirm-btn" onclick="verifyDemoPayment()">Confirm Demo Payment</button>
                <button class="payment-cancel-btn" onclick="cancelPendingPayment()">Cancel</button>
            </div>
        </div>
    `;

    const qrContainer = document.getElementById("paymentQRCode");

    if (typeof QRCode !== "undefined") {
        new QRCode(qrContainer, {
            text: JSON.stringify({
                system: "ParkSmart",
                amount: PARKING_FEE,
                slot: pendingPayment.slotId,
                user: pendingPayment.userId
            }),
            width: 160,
            height: 160,
            colorDark: "#101827",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
    } else {
        qrContainer.textContent = "QR library unavailable. Reload with internet.";
    }
}

function verifyDemoPayment() {
    if (!pendingPayment) return;

    const user = getCurrentParkingUser();

    if (!user || user.id !== pendingPayment.userId) {
        alert("Payment session invalid!");
        return;
    }

    const locationId = pendingPayment.locationId;
    const locationSlots = parkingLocations[locationId];

    const slot = locationSlots.find(item => item.id === pendingPayment.slotId);

    if (!slot || slot.status !== "available") {
        alert("Sorry! This slot is no longer available.");
        pendingPayment = null;
        showBookingDetails();
        return;
    }

    if (getActiveBooking()) {
        alert("You already have an active booking!");
        pendingPayment = null;
        showBookingDetails();
        return;
    }

    const booking = {
        id: "PS" + Date.now(),
        userId: user.id,
        userName: user.name,
        slotId: pendingPayment.slotId,
        locationId,
        locationName: PARKING_LOCATIONS[locationId].name,
        amount: PARKING_FEE,
        paymentStatus: "Paid",
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
        status: "Confirmed"
    };

    slot.status = "reserved";

    const myBookings = getMyBookings();
    myBookings[locationId] = booking;
    saveMyBookings(myBookings);

    pendingPayment = null;

    saveParkingData();
    renderParkingSlots();
    showBookingDetails();

    alert("Demo payment confirmed! Your parking slot is reserved.");
}

function cancelPendingPayment() {
    pendingPayment = null;
    showBookingDetails();
}

function showBookingDetails() {
    const container = document.getElementById("bookingDetails");
    if (!container) return;

    const booking = getActiveBooking();

    if (!booking) {
        container.innerHTML = `
            <div class="booking-empty">
                <div class="booking-empty-icon">🅿️</div>
                <h3>No Active Booking</h3>
                <p>Your parking ticket and booking information will appear here.</p>
                <a href="#parking" class="booking-empty-link">Explore Available Slots</a>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="booking-card confirmed-card">
            <div class="booking-card-top">
                <span class="booking-icon">🎟️</span>
                <span class="booking-status confirmed-status">✓ CONFIRMED</span>
            </div>
            <h3>Your Parking Reservation</h3>
            <p class="booking-subtitle">Your parking slot has been successfully reserved.</p>
            <div class="booking-ticket-highlight">
                <span>BOOKING ID</span>
                <strong>${booking.id}</strong>
            </div>
            <div class="booking-info-grid">
                <div class="booking-info-item">
                    <span>Customer Name</span>
                    <strong>${booking.userName || "User"}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Parking Location</span>
                    <strong>${booking.locationName}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Parking Slot</span>
                    <strong>${booking.slotId}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Booking Date</span>
                    <strong>${booking.date}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Booking Time</span>
                    <strong>${booking.time}</strong>
                </div>
                <div class="booking-info-item">
                    <span>Booking Status</span>
                    <strong class="text-success">${booking.status}</strong>
                </div>
            </div>
            <div class="booking-payment-summary">
                <div>
                    <span>Amount Paid</span>
                    <strong>Rs. ${booking.amount || PARKING_FEE}</strong>
                </div>
                <span class="paid-pill">✓ ${booking.paymentStatus || "Paid"}</span>
            </div>
            <div class="ticket-divider"></div>
            <h3 class="qr-heading">Your Digital Parking Ticket</h3>
            <div id="qrCode" class="booking-qr"></div>
            <p class="qr-note">Present this QR ticket to the parking administrator for verification.</p>
            <button class="booking-cancel-btn" onclick="cancelBooking()">Cancel Booking</button>
        </div>
    `;

    const qrContainer = document.getElementById("qrCode");

    if (typeof QRCode !== "undefined") {
        new QRCode(qrContainer, {
            text: booking.id,
            width: 160,
            height: 160,
            colorDark: "#101827",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
    } else {
        qrContainer.textContent = "QR library unavailable. Reload with internet.";
    }
}

function cancelBooking() {
    const booking = getActiveBooking();
    if (!booking) return;

    if (!confirm("Are you sure you want to cancel your booking?")) return;

    const locationSlots = parkingLocations[booking.locationId];

    if (locationSlots) {
        const slot = locationSlots.find(item => item.id === booking.slotId);
        if (slot && slot.status === "reserved") {
            slot.status = "available";
        }
    }

    const myBookings = getMyBookings();
    delete myBookings[booking.locationId];
    saveMyBookings(myBookings);

    localStorage.setItem("parkSmartLocations", JSON.stringify(parkingLocations));

    parkingSlots = parkingLocations[currentLocation];
    saveParkingData();
    renderParkingSlots();
    showBookingDetails();

    alert("Booking cancelled successfully!");
}

showBookingDetails();
