import readline from "readline";
import roomsData from "../data/rooms.json" assert { type: "json" };
import Player from "./Player.js";
import Room from "./Room.js";

const rooms = roomsData.map(r => new Room(r));

export default class GameManager {
  constructor() {
    this.currentRoom = "PLAYER_SPAWN";
    this.playerName = "";
    this.player = null;
  }

  print(msg = "") {
    console.log(msg);
  }

  async getInput(q) {
    const read = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    return new Promise(resolve => {
      read.question(q, input => {
        read.close();
        resolve(input);
      });
    });
  }

  async chattySpeaks(lines) {
    if (!lines || !Array.isArray(lines) || lines.length === 0) return;
    return new Promise(resolve => {
      let i = 0;
      const talk = () => {
        this.print(lines[i]);
        i++;
        if (i < lines.length) {
          setTimeout(talk, 700);
        } else {
          resolve();
        }
      };
      talk();
    });
  }

  async startGame() {
    for (let i = 0; i < 8; i++) this.print(".");
    const name = await this.getInput("Enter your name, pal: ");
    this.print(`\nWelcome to KN world, ${name}!`);
    this.player = new Player(name);
    this.playerName = name;
    this.print(`\n**${this.player.name} SPAWNS**\n`);
    await this.gotoRoom(this.currentRoom);
  }

  findRoomById(id) {
    return rooms.find(r => r.id === id);
  }

  normalize(s = "") {
    return s.toLowerCase().trim();
  }

  getCurrentRoom() {
    return this.findRoomById(this.currentRoom);
  }

  printActions(room) {
    this.print("\nEXITS:");
    room.exits.forEach(e => {
      const tag = e.closed ? "(closed)" : "";
      this.print(`Direction - ${e.direction}, To - ${e.to} ${tag}`);
    });

    this.print("\nITEMS IN ROOM:");
    if (room.dark && !this.player.flashlightOn) {
      this.print("Too dark to see anything.");
      return;
    }

    if (room.items.length === 0) {
      this.print("None.");
    } else {
      room.items.forEach(it => {
        if (!it.hidden) this.print(it.name);
      });
    }
  }

  printCommands() {
    this.print("\nCOMMANDS:");
    this.print("GO [direction]");
    this.print("TAKE [item]");
    this.print("USE [item]");
    this.print("SHIFT [object]");
    this.print("INVENTORY");
    this.print("LOOK");
    this.print("QUIT");
  }

  async gotoRoom(id) {
    const room = this.findRoomById(id);
    this.currentRoom = room.id;

    await new Promise(res => setTimeout(res, 700));

    this.print("ROOM NAME:");
    this.print(room.name);
    this.print("\nROOM DESCRIPTION:");
    room.description.forEach(t => this.print(t));

    if (room.dark && !this.player.flashlightOn) {
      this.print("\nIt's pitch dark here. You can't see anything.");
    } else {
      if (room.image) this.print(`\n[Image clue: ${room.image}]`);
    }

    this.print("\nCHATTY:");
    await this.chattySpeaks(room.chatty);

    this.printActions(room);
    this.print("\n-------------------\n");
    this.printCommands();
    await this.getCommand();
  }

  async getCommand() {
    const input = await this.getInput(`\nEnter your command, ${this.playerName}: `);
    if (!input) return this.getCommand();

    const parts = input.trim().split(" ").filter(Boolean);
    const action = parts[0].toUpperCase();
    const arg = parts.slice(1).join(" ").trim();
    const room = this.getCurrentRoom();

    switch (action) {
      case "GO": {
        if (!arg) {
          this.print("Go where?");
          return this.getCommand();
        }

        const dir = this.normalize(arg);
        const exit = room.exits.find(e => this.normalize(e.direction) === dir);

        if (!exit) {
          this.print("NOPE! That direction doesn't exist.");
          return this.getCommand();
        }

        if (exit.closed) {
          if (exit.requires)
            this.print(`Locked. Maybe try: USE ${exit.requires}`);
          else
            this.print("It's closed.");
          return this.getCommand();
        }

        await this.gotoRoom(exit.to);
        break;
      }

      case "LOOK":
        await this.gotoRoom(this.currentRoom);
        break;

      case "TAKE": {
        if (!arg) {
          this.print("Take what?");
          return this.getCommand();
        }
        if (room.dark && !this.player.flashlightOn) {
          this.print("Too dark to take anything.");
          return this.getCommand();
        }

        const item = room.items.find(i => this.normalize(i.name) === this.normalize(arg) && !i.hidden);
        if (!item) {
          this.print("That item isn't here.");
          return this.getCommand();
        }

        this.player.addItem(item.name);
        room.items = room.items.filter(i => this.normalize(i.name) !== this.normalize(item.name));
        this.print(`You picked up: ${item.name}`);
        return this.getCommand();
      }

      case "INVENTORY":
        if (this.player.inventory.length === 0)
          this.print("Inventory empty.");
        else {
          this.print("You have:");
          this.player.inventory.forEach(i => this.print(`- ${i}`));
        }
        return this.getCommand();

      case "USE": {
        if (!arg) {
          this.print("Use what?");
          return this.getCommand();
        }

        const item = this.normalize(arg);
        if (!this.player.hasItem(item)) {
          this.print("You don't have that.");
          return this.getCommand();
        }

        if (item === "flashlight") {
          this.player.flashlightOn = !this.player.flashlightOn;
          this.print(this.player.flashlightOn ? "Flashlight ON." : "Flashlight OFF.");
          return this.getCommand();
        }

        if (item === "rusty key") {
          const door = room.exits.find(e => e.closed && this.normalize(e.requires) === "rusty key");
          if (door) {
            door.closed = false;
            this.print("The door unlocks with a crunchy groan.");
          } else {
            this.print("Using that here does nothing.");
          }
          return this.getCommand();
        }

        if (item === "axe") {
          if (this.currentRoom === "BED_ROOM") {
            const win = room.items.find(i => this.normalize(i.name) === "window");
            if (win && !win.hidden) {
              this.print("You smash the window open! Fresh air hits your face.");
              this.print("\nCONGRATULATIONS — YOU ESCAPED!");
              process.exit(0);
            } else {
              this.print("You can't see any window. Maybe move something?");
            }
          } else {
            this.print("Using an axe here would just be… messy.");
          }
          return this.getCommand();
        }

        this.print("Nothing happens.");
        return this.getCommand();
      }

      case "SHIFT": {
        if (!arg) {
          this.print("Shift what?");
          return this.getCommand();
        }

        const obj = this.normalize(arg);
        if (this.currentRoom === "BED_ROOM" && obj === "cupboard") {
          const win = room.items.find(i => this.normalize(i.name) === "window");
          if (win && win.hidden) {
            win.hidden = false;
            this.print("You drag the cupboard aside. A dusty window appears.");
          } else {
            this.print("Cupboard already moved.");
          }
          return this.getCommand();
        }

        this.print("That doesn't move.");
        return this.getCommand();
      }

      case "QUIT":
        this.print("Thanks for playing!");
        process.exit(0);

      default:
        this.print("Unknown command.");
        return this.getCommand();
    }
  }
}
