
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

// API ROUTES WILL BE ADDED HERE

export default router;
