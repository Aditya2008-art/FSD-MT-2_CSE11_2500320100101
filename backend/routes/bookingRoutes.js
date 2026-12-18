
import express from "express";
import mongoose from "mongoose";

const router = express.Router();

// Booking Schema
const bookingSchema = new mongoose.Schema({

    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: true
    },

    roomID: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Room",
        required: true
    },

    checkInDate: {
        type: Date,
        required: true
    },

    checkOutDate: {
        type: Date,
        required: true
    },

    numberOfGuests: {
        type: Number,
        required: true,
        min: 1
    },

    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },

    bookingStatus: {
        type: String,
        enum: ["confirmed", "cancelled"],
        default: "confirmed"
    },

    bookingDate: {
        type: Date,
        default: Date.now
    }

});

// Create Booking Model
const Booking = mongoose.model("Booking", bookingSchema);

// POST - Create a booking
router.post("/", async (req, res) => {
    try {

        const {
            customerId,
            roomID,
            checkInDate,
            checkOutDate,
            numberOfGuests
        } = req.body;

        // Check required fields
        if (!customerId || !roomID || !checkInDate ||
            !checkOutDate || numberOfGuests === undefined) {

            return res.status(400).json({
                success: false,
                message: "All booking fields are required"
            });
        }

        // Validate MongoDB IDs
        if (!mongoose.isValidObjectId(customerId) ||
            !mongoose.isValidObjectId(roomID)) {

            return res.status(400).json({
                success: false,
                message: "Invalid customer ID or room ID"
            });
        }

        // Validate number of guests
        if (!Number.isInteger(Number(numberOfGuests)) ||
            Number(numberOfGuests) < 1) {

            return res.status(400).json({
                success: false,
                message: "Number of guests must be a positive integer"
            });
        }

        // Validate dates
        const checkIn = new Date(checkInDate);
        const checkOut = new Date(checkOutDate);

        if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid check-in or check-out date"
            });
        }

        if (checkOut <= checkIn) {
            return res.status(400).json({
                success: false,
                message: "Check-out date must be after check-in date"
            });
        }

        // Find customer
        const customer = await mongoose.model("Customer").findById(customerId);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        // Find room
        const room = await mongoose.model("Room").findById(roomID);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found"
            });
        }

        // Check room status
        if (room.status !== "available") {
            return res.status(400).json({
                success: false,
                message: "Room is not available for booking"
            });
        }

        // Check room capacity
        if (Number(numberOfGuests) > room.capacity) {
            return res.status(400).json({
                success: false,
                message: `Room capacity is ${room.capacity} guests`
            });
        }

        // Check overlapping bookings
        const existingBooking = await Booking.findOne({
            roomID: roomID,
            bookingStatus: "confirmed",
            checkInDate: { $lt: checkOut },
            checkOutDate: { $gt: checkIn }
        });

        if (existingBooking) {
            return res.status(409).json({
                success: false,
                message: "Room is already booked for the selected dates"
            });
        }

        // Calculate number of nights
        const millisecondsPerDay = 1000 * 60 * 60 * 24;

        const numberOfNights = Math.ceil(
            (checkOut - checkIn) / millisecondsPerDay
        );

        // Calculate total amount on the server
        const totalAmount = numberOfNights * room.pricePerNight;

        // Create booking
        const newBooking = new Booking({
            customerId,
            roomID,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            numberOfGuests: Number(numberOfGuests),
            totalAmount
        });

        const savedBooking = await newBooking.save();

        // Return booking with customer and room details
        const populatedBooking = await Booking.findById(savedBooking._id)
            .populate("customerId")
            .populate("roomID");

        res.status(201).json({
            success: true,
            message: "Room booked successfully",
            booking: populatedBooking
        });

    } catch (error) {

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET - Retrieve all bookings
router.get("/", async (req, res) => {
    try {

        const bookings = await Booking.find()
            .populate("customerId")
            .populate("roomID");

        res.status(200).json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET - Retrieve booking by ID
router.get("/:id", async (req, res) => {
    try {

        const id = req.params.id;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID"
            });
        }

        const booking = await Booking.findById(id)
            .populate("customerId")
            .populate("roomID");

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        res.status(200).json({
            success: true,
            booking
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET - Retrieve bookings by customer ID
router.get("/customer/:customerId", async (req, res) => {
    try {

        const customerId = req.params.customerId;

        if (!mongoose.isValidObjectId(customerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID"
            });
        }

        const customer = await mongoose.model("Customer")
            .findById(customerId);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        const bookings = await Booking.find({ customerId })
            .populate("customerId")
            .populate("roomID");

        res.status(200).json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// PUT - Cancel a booking
router.put("/:id/cancel", async (req, res) => {
    try {

        const id = req.params.id;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID"
            });
        }

        const booking = await Booking.findById(id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        if (booking.bookingStatus === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Booking is already cancelled"
            });
        }

        booking.bookingStatus = "cancelled";

        await booking.save();

        const populatedBooking = await Booking.findById(id)
            .populate("customerId")
            .populate("roomID");

        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            booking: populatedBooking
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

export default router;
