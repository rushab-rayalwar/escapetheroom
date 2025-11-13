export default class Player {
    constructor(name) {
      this.name = name;
      this.inventory = [];
      this.flashlightOn = false;
    }
  
    hasItem(itemName) {
      return this.inventory.some(i => i.toLowerCase() === itemName.toLowerCase());
    }
  
    addItem(itemName) {
      this.inventory.push(itemName);
    }
  
    removeItem(itemName) {
      this.inventory = this.inventory.filter(i => i.toLowerCase() !== itemName.toLowerCase());
    }
  }
  