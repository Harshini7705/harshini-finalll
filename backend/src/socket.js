/**
 * Socket.io for real-time updates
 * Emits: issue:created, issue:updated, issue:status, notification
 */
const { Server } = require('socket.io');

function initSocket(httpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:5173',
            credentials: true,
        },
    });

    io.on('connection', (socket) => {
        socket.on('join:room', (room) => {
            socket.join(room);
        });
        socket.on('leave:room', (room) => {
            socket.leave(room);
        });
    });

    const emit = (event, data) => {
        io.emit(event, data);
    };

    return { io, emit };
}

module.exports = { initSocket };
