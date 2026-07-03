export function registerHandlers(io, socket) {
  socket.on('join:role', ({ role, userId }) => {
    if (role) {
      socket.join(`role:${role}`);
      console.log(`User ${userId} joined role room: role:${role}`);
    }
    if (userId) {
      socket.join(`user:${userId}`);
    }
  });

  socket.on('join:ward', ({ ward }) => {
    if (ward) {
      socket.join(`ward:${ward}`);
    }
  });

  // Phase 4: Bed status updates
  socket.on('bed:update', (data) => {
    io.emit('bed:statusChanged', data);
  });

  // Phase 8: Nurse call
  socket.on('nurse:call', (data) => {
    io.to('role:NURSE').emit('nurse:incomingCall', data);
  });

  socket.on('nurse:callUpdate', (data) => {
    io.emit('nurse:callStatusChanged', data);
  });
}
