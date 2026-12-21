import dotenv from "dotenv"

if (process.env.NODE_ENV !== "test") {
  dotenv.config()
} else {
  console.log("Not loading .env since this is a test env")
}

const SECURITY_CONFIG = {
  name: "ECDSA",
  namedCurve: "P-384",
  namedHash: "SHA-384",
}

const MAX_TOKEN_LENGTH = 100
const MAX_UUID_LENGTH = 36
const MAX_FILE_SIZE = 2097152 * 8
const MAX_FILE_EXTENSION_LENGTH = 30 // e.g. '.jpeg', '.gltf', '.packed-gltf'
const SETUP_TOKEN = "setup"
const SETUP_TOKEN_COUNTER = 1
const CONTENT_TYPE_JSON = { "Content-Type": "application/json" }
const ASSETS_DIR = process.env.ASSETS_DIR
const SCREENSHOTS_DIR = process.env.SCREENSHOTS_DIR || ASSETS_DIR
const TMP_DIR = process.env.TMP_DIR || ASSETS_DIR
const PASSWORD_LENGTH_MINIMUM = 6
const PORT = process.env.PORT || 3000
const YGARBAGE_COLLECTION = process.env.GC !== "0"
const YPERSISTENCE = process.env.YPERSISTENCE

const DATABASE_URL = process.env.DATABASE_URL
// --- OR ---
const DATABASE_NAME = process.env.DATABASE_NAME || "relm"
const DATABASE_HOST = process.env.DATABASE_HOST || "/var/run/postgresql"
// NOTE: Password should not be set if using postgres peer authentication
const DATABASE_PASSWORD = process.env.DATABASE_PASSWORD

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID
const TWILIO_API_KEY = process.env.TWILIO_API_KEY
const TWILIO_API_SECRET = process.env.TWILIO_API_SECRET

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET

const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID
const LINKEDIN_CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET

const FACEBOOK_CLIENT_ID = process.env.FACEBOOK_CLIENT_ID
const FACEBOOK_CLIENT_SECRET = process.env.FACEBOOK_CLIENT_SECRET

const TWITTER_API_KEY = process.env.TWITTER_API_KEY
const TWITTER_API_SECRET = process.env.TWITTER_API_SECRET

const SPACES_KEY = process.env.SPACES_KEY
const SPACES_SECRET = process.env.SPACES_SECRET
const SPACES_BUCKET = process.env.SPACES_BUCKET
const SPACES_ENDPOINT = process.env.SPACES_ENDPOINT || "sfo3.digitaloceanspaces.com"

const JWTSECRET = process.env.JWTSECRET

const UNSAFE_AUTOINIT = process.env.RELM_UNSAFE_AUTOINIT === "true"

function kolaEntity(id: string, name: string, pos: number[], kind: string, size: number[], color: string, collider?: string) {
  const e: any = { id, name, parent: null, children: [], meta: {},
    Transform: { position: pos, rotation: [0, 0, 0, 1], scale: [1, 1, 1] },
    Shape3: { kind, size, detail: 0.9, color, emissive: "#000000", roughness: 0.75, metalness: 0.05, textureScale: 1, textureRotate: 0 } }
  if (collider) { e.Collider3 = { kind: collider, shape: kind, size, offset: [0, 0, 0], density: 1, friction: 0.5 }; e.Collider3Active = {} }
  return e
}
const kolaEntities: any[] = [
  kolaEntity("kola-ground", "Ground", [0, -0.7, 0], "CYLINDER", [120, 1, 1], "#4e8a45", "GROUND"),
  { id: "kola-sky", name: "Skybox", parent: null, children: [], meta: {}, Skybox: { image: { name: "", filename: "", url: "https://assets.ourrelm.com/edc3d0040ef1e1feece33adef09b32c4-7496.webp" } } },
  kolaEntity("kola-plaza", "Plaza", [0, -0.15, 0], "CYLINDER", [16, 0.3, 1], "#cbb98a", "GROUND"),
  kolaEntity("kola-fountain", "Fountain", [0, 0.6, 0], "CYLINDER", [4, 1.2, 1], "#7fb3d5", "BARRIER"),
  kolaEntity("kola-fountain-top", "FountainTop", [0, 1.8, 0], "SPHERE", [1.6, 1, 1], "#aed6f1"),
]
const treeSpots = [[-14,-10],[14,-12],[-20,6],[20,8],[-10,18],[12,20],[-26,-22],[26,-24],[-30,20],[30,24],[0,-28],[-18,-30],[18,-32],[34,0],[-34,-4],[8,-18],[-8,-16],[24,16],[-24,14]]
treeSpots.forEach(([x,z],i)=>{
  kolaEntities.push(kolaEntity(`kola-trunk-${i}`,"TreeTrunk",[x,1.2,z],"CYLINDER",[0.7,2.6,1],"#7a5230","BARRIER"))
  kolaEntities.push(kolaEntity(`kola-leaf-${i}`,"TreeLeaves",[x,4.2,z],"SPHERE",[4.2,1,1], i%3?"#2e7d32":"#43a047"))
})
const houseSpots = [[-16,-26,"#e8dcc3"],[16,-28,"#dcc7e8"],[-28,2,"#c3d9e8"],[28,4,"#e8c3c3"],[-14,28,"#d9e8c3"],[15,30,"#e8dfc3"]]
houseSpots.forEach(([x,z,c],i)=>{
  kolaEntities.push(kolaEntity(`kola-house-${i}`,"House",[x,2,z],"BOX",[7,4,6],c as string,"BARRIER"))
  kolaEntities.push(kolaEntity(`kola-roof-${i}`,"Roof",[x,4.8,z],"CYLINDER",[8.5,1.6,1],"#8d4b3a"))
  kolaEntities.push(kolaEntity(`kola-door-${i}`,"Door",[x,1.1,(z as number)+3.05],"BOX",[1.4,2.2,0.2],"#5d4037"))
})
const rockSpots = [[-8,-8],[9,-6],[-22,-14],[22,-16],[-6,24],[7,26],[36,-14],[-36,12],[40,14],[-40,-18]]
rockSpots.forEach(([x,z],i)=>kolaEntities.push(kolaEntity(`kola-rock-${i}`,"Rock",[x,0.5,z],"SPHERE",[1.8+(i%3)*0.7,1,1],"#8a8d91","BARRIER")))
const lampSpots = [[-6,-6],[6,-6],[-6,10],[6,10],[0,-14],[-12,0],[12,0]]
lampSpots.forEach(([x,z],i)=>{
  kolaEntities.push(kolaEntity(`kola-lamp-${i}`,"LampPost",[x,1.6,z],"CYLINDER",[0.25,3.2,1],"#37474f","BARRIER"))
  const glow = kolaEntity(`kola-glow-${i}`,"LampGlow",[x,3.4,z],"SPHERE",[0.8,1,1],"#ffe082"); glow.Shape3.emissive = "#ffca28"; kolaEntities.push(glow)
})
const DEFAULT_RELM_CONTENT = { entities: kolaEntities, entryways: { default: [0, 1, 10] }, settings: {}, documents: {} }

export const config = {
  SECURITY_CONFIG,
  MAX_TOKEN_LENGTH,
  MAX_UUID_LENGTH,
  MAX_FILE_SIZE,
  MAX_FILE_EXTENSION_LENGTH,
  SETUP_TOKEN,
  SETUP_TOKEN_COUNTER,
  CONTENT_TYPE_JSON,
  ASSETS_DIR,
  SCREENSHOTS_DIR,
  TMP_DIR,
  PASSWORD_LENGTH_MINIMUM,
  PORT,
  YGARBAGE_COLLECTION,
  YPERSISTENCE,
  DATABASE_URL,
  DATABASE_NAME,
  DATABASE_HOST,
  DATABASE_PASSWORD,
  TWILIO_ACCOUNT_SID,
  TWILIO_API_KEY,
  TWILIO_API_SECRET,
  SPACES_KEY,
  SPACES_SECRET,
  SPACES_BUCKET,
  SPACES_ENDPOINT,
  JWTSECRET,
  DEFAULT_RELM_CONTENT,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  LINKEDIN_CLIENT_ID,
  LINKEDIN_CLIENT_SECRET,
  FACEBOOK_CLIENT_ID,
  FACEBOOK_CLIENT_SECRET,
  TWITTER_API_KEY,
  TWITTER_API_SECRET,
  UNSAFE_AUTOINIT,
}

// console.log("CONFIG", config);
