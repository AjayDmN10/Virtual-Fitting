import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('wardrobe.db');

export const initDB = () => {
  try {
    db.execSync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS wardrobe_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        type TEXT,
        style TEXT,
        color TEXT,
        image_uri TEXT
      );
    `);
    
    // Seed with initial items if empty
    const count = db.getFirstSync('SELECT COUNT(*) as count FROM wardrobe_items');
    if (count.count === 0) {
      db.runSync(
        'INSERT INTO wardrobe_items (name, type, style, color, image_uri) VALUES (?, ?, ?, ?, ?)',
        ["Black T-Shirt", "top", "Casual", "Black", "https://raw.githubusercontent.com/expo/expo/main/templates/expo-template-blank/assets/icon.png"]
      );
    }
    console.log("Database initialized");
  } catch (error) {
    console.error("Error initializing database", error);
  }
};

export const getWardrobeItems = () => {
  return db.getAllSync('SELECT * FROM wardrobe_items ORDER BY id DESC');
};

export const getWardrobeItemsByStyle = (style) => {
  return db.getAllSync('SELECT * FROM wardrobe_items WHERE style = ? ORDER BY id DESC', [style]);
};

export const addWardrobeItem = (name, type, style, color, image_uri) => {
  const result = db.runSync(
    'INSERT INTO wardrobe_items (name, type, style, color, image_uri) VALUES (?, ?, ?, ?, ?)',
    [name, type, style, color, image_uri]
  );
  return { id: result.lastInsertRowId, name, type, style, color, image_uri };
};

export const deleteWardrobeItem = (id) => {
  db.runSync('DELETE FROM wardrobe_items WHERE id = ?', [id]);
};
