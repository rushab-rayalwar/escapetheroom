export default class Room {
    constructor(roomObj) {
      this.id = roomObj._id;
      this.name = roomObj.name;
      this.description = roomObj.description || [];
      this.chatty = roomObj.chatty || [];
      this.exits = roomObj.exits || [];
      this.items = roomObj.items || [];
      this.dark = roomObj.dark || false;
      this.image = roomObj.image || null;
    }
  }
  