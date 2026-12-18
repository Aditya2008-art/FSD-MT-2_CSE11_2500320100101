
import express from "express";
import mongoose from "mongoose";

const router = express.Router();

// Room Schema
const roomSchema = new mongoose.Schema({

    roomNumber: {
        type: Number,
        required: true,
        unique: true
    },

    roomType: {
        type: String,
        required: true,
        enum: ["single", "double", "deluxe"]
    },

    pricePerNight: {
        type: Number,
        required: true,
        min: 0
    },

    capacity: {
        type: Number,
        required: true,
        min: 1
    },

    amenities: {
        type: [String],
        default: []
    },

    status: {
        type: String,
        enum: ["available", "maintenance"],
        default: "available"
    }

}, {
    timestamps: {
        createdAt: true,
        updatedAt: false
    }
});

// Create Room Model
const Room = mongoose.model("Room", roomSchema);


// 1. POST: Add a new room
router.post("/", async (req, res, next) => {
    try {

        const {
            roomNumber,
            roomType,
            pricePerNight,
            capacity,
            amenities,
            status
        } = req.body;

        const newRoom = new Room({
            roomNumber,
            roomType,
            pricePerNight,
            capacity,
            amenities,
            status
        });

        const savedRoom = await newRoom.save();

        res.status(201).json({
            success: true,
            message: "Room added successfully",
            room: savedRoom
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Room number already exists"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
});


// 2. GET: Retrieve all rooms
router.get("/", async (req, res, next) => {
    try {

        const rooms = await Room.find();

        res.status(200).json({
            success: true,
            count: rooms.length,
            rooms: rooms
        });

    } catch (error) {
        next(error);
    }
});


// 3. GET: Retrieve room by ID
router.get("/:id", async (req, res, next) => {
    try {

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid room ID"
            });
        }

        const room = await Room.findById(req.params.id);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found"
            });
        }

        res.status(200).json({
            success: true,
            room: room
        });

    } catch (error) {
        next(error);
    }
});


// 4. PUT: Update room details
router.put("/:id", async (req, res, next) => {
    try {

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid room ID"
            });
        }

        const updatedRoom = await Room.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedRoom) {
            return res.status(404).json({
                success: false,
                message: "Room not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Room updated successfully",
            room: updatedRoom
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Room number already exists"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
});


// 5. DELETE: Delete a room
router.delete("/:id", async (req, res, next) => {
    try {

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid room ID"
            });
        }

        const deletedRoom = await Room.findByIdAndDelete(req.params.id);

        if (!deletedRoom) {
            return res.status(404).json({
                success: false,
                message: "Room not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Room deleted successfully",
            room: deletedRoom
        });

    } catch (error) {
        next(error);
    }
});

export default router;
