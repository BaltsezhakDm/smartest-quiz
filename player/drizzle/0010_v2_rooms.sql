CREATE TABLE IF NOT EXISTS v2_rooms (
 id TEXT PRIMARY KEY NOT NULL,
 host_hash TEXT NOT NULL,
 invite_hash TEXT NOT NULL,
 viewer_hash TEXT NOT NULL,
 version INTEGER NOT NULL,
 epoch INTEGER NOT NULL,
 phase TEXT NOT NULL,
 deadline INTEGER,
 expires INTEGER NOT NULL,
 state_json TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS v2_presence (
 room TEXT NOT NULL,
 player_id INTEGER NOT NULL,
 last_seen INTEGER NOT NULL,
 rtt INTEGER,
 rtt_at INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(room,player_id),
 FOREIGN KEY(room) REFERENCES v2_rooms(id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS v2_audio (
 room TEXT NOT NULL,
 id TEXT NOT NULL,
 mime TEXT NOT NULL,
 size INTEGER NOT NULL,
 status TEXT NOT NULL,
 PRIMARY KEY(room,id),
 FOREIGN KEY(room) REFERENCES v2_rooms(id) ON DELETE CASCADE
);
