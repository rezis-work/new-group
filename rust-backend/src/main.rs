use std::{
    collections::HashMap,
    env,
    fs,
    net::SocketAddr,
    path::PathBuf,
    sync::{Arc, Mutex},
    time::{Instant, SystemTime, UNIX_EPOCH},
};

use axum::{
    extract::{Path, State},
    http::{header, HeaderMap, HeaderValue, Method, StatusCode},
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::{get, patch, post},
    Json, Router,
};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine as _};
use hmac::{Hmac, Mac};
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::Sha256;
use tower_http::cors::{Any, CorsLayer};
use tracing::{info, warn};

type HmacSha256 = Hmac<Sha256>;

const EMBEDDED_CATALOG_JSON: &str = include_str!("../data/projects_catalog.json");
const ADMIN_COOKIE_NAME: &str = "ng_admin_session";

#[derive(Deserialize)]
struct CatalogFile {
    projects: Vec<Value>,
    #[serde(rename = "unitsByProject")]
    units_by_project: HashMap<String, Vec<Value>>,
}

struct AppState {
    db: Mutex<Connection>,
    catalog_projects: Vec<Value>,
    catalog_project_map: HashMap<String, Value>,
    catalog_unit_meta: HashMap<String, (Value, Value)>, // id -> (slot, viewLabel)
    started_at: Instant,
    admin_email: String,
    admin_password: String,
    admin_secret: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct LeadRecord {
    id: i64,
    source: String,
    name: String,
    phone: String,
    email: String,
    message: String,
    project_slug: Option<String>,
    project_title: Option<String>,
    floor: Option<i64>,
    flat_number: Option<i64>,
    area_sqm: Option<f64>,
    price_usd: Option<i64>,
    plan_summary: Option<String>,
    status: String,
    created_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SubscriberRecord {
    id: i64,
    email: String,
    created_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AIConversationRecord {
    id: i64,
    project_slug: Option<String>,
    intent: String,
    provider: String,
    user_message: String,
    ai_reply: String,
    duration_ms: i64,
    created_at: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreateLeadInput {
    source: Option<String>,
    name: String,
    phone: String,
    email: Option<String>,
    message: Option<String>,
    project_slug: Option<String>,
    project_title: Option<String>,
    floor: Option<i64>,
    flat_number: Option<i64>,
    area_sqm: Option<f64>,
    price_usd: Option<i64>,
    plan_summary: Option<String>,
}

#[derive(Deserialize)]
struct NewsletterInput {
    email: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct LogAiInput {
    project_slug: Option<String>,
    intent: String,
    provider: String,
    user_message: String,
    ai_reply: String,
    duration_ms: i64,
}

#[derive(Deserialize)]
struct LoginInput {
    email: String,
    password: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdateUnitInput {
    status: Option<String>,
    price_per_sqm_usd: Option<i64>,
    area_sqm: Option<f64>,
    sketchfab_embed_url: Option<Option<String>>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdateProjectInput {
    status: Option<String>,
    delivery_condition: Option<String>,
    end_date: Option<String>,
    price_from_per_sqm_usd: Option<i64>,
}

#[derive(Deserialize)]
struct UpdateLeadStatusInput {
    status: String,
}

#[derive(Serialize, Deserialize)]
struct SessionClaims {
    email: String,
    exp: u64,
}

fn resolve_db_path() -> PathBuf {
    if let Ok(p) = env::var("DATABASE_PATH") {
        return PathBuf::from(p);
    }
    let parent_db = PathBuf::from("../data/newgroup.db");
    if parent_db.parent().map(|p| p.exists()).unwrap_or(false) {
        return parent_db;
    }
    PathBuf::from("./data/newgroup.db")
}

fn init_database(conn: &Connection, catalog: &CatalogFile) -> rusqlite::Result<()> {
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;
        PRAGMA busy_timeout = 5000;

        CREATE TABLE IF NOT EXISTS projects (
          slug TEXT PRIMARY KEY,
          status TEXT NOT NULL,
          delivery_condition TEXT NOT NULL,
          end_date TEXT NOT NULL,
          price_from_per_sqm_usd INTEGER NOT NULL,
          sold_percentage INTEGER NOT NULL,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS units (
          id TEXT PRIMARY KEY,
          project_slug TEXT NOT NULL,
          floor INTEGER NOT NULL,
          flat_number INTEGER NOT NULL,
          variant_code TEXT NOT NULL,
          rooms INTEGER NOT NULL,
          area_sqm REAL NOT NULL,
          living_sqm REAL NOT NULL,
          balcony_sqm REAL NOT NULL,
          orientation TEXT NOT NULL,
          status TEXT NOT NULL,
          price_per_sqm_usd INTEGER NOT NULL,
          total_price_usd INTEGER NOT NULL,
          official_render_url TEXT,
          official_floor_plan_url TEXT,
          sketchfab_embed_url TEXT,
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (project_slug) REFERENCES projects(slug) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_units_project_floor ON units(project_slug, floor);
        CREATE INDEX IF NOT EXISTS idx_units_status ON units(status);

        CREATE TABLE IF NOT EXISTS leads (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          source TEXT NOT NULL,
          name TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          message TEXT NOT NULL DEFAULT '',
          project_slug TEXT,
          project_title TEXT,
          floor INTEGER,
          flat_number INTEGER,
          area_sqm REAL,
          price_usd INTEGER,
          plan_summary TEXT,
          status TEXT NOT NULL DEFAULT 'NEW',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS newsletter_subscribers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT NOT NULL UNIQUE,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS ai_conversations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_slug TEXT,
          intent TEXT NOT NULL DEFAULT 'general',
          provider TEXT NOT NULL DEFAULT 'langgraph-local',
          user_message TEXT NOT NULL,
          ai_reply TEXT NOT NULL,
          duration_ms INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        ",
    )?;

    let count: i64 = conn.query_row("SELECT COUNT(*) FROM projects", [], |r| r.get(0))?;
    if count == 0 {
        info!("Seeding fresh SQLite database from embedded New Group catalog...");
        let tx = conn.unchecked_transaction()?;
        for p in &catalog.projects {
            let slug = p["slug"].as_str().unwrap_or_default();
            tx.execute(
                "INSERT INTO projects (slug, status, delivery_condition, end_date, price_from_per_sqm_usd, sold_percentage)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![
                    slug,
                    p["status"].as_str().unwrap_or("ACTIVE"),
                    p["deliveryCondition"].as_str().unwrap_or("GREEN_FRAME"),
                    p["endDate"].as_str().unwrap_or(""),
                    p["priceFromPerSqmUsd"].as_i64().unwrap_or(1500),
                    p["soldPercentage"].as_i64().unwrap_or(0),
                ],
            )?;

            if let Some(units) = catalog.units_by_project.get(slug) {
                for u in units {
                    tx.execute(
                        "INSERT INTO units (
                            id, project_slug, floor, flat_number, variant_code, rooms,
                            area_sqm, living_sqm, balcony_sqm, orientation, status,
                            price_per_sqm_usd, total_price_usd,
                            official_render_url, official_floor_plan_url, sketchfab_embed_url
                         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)",
                        params![
                            u["id"].as_str().unwrap_or_default(),
                            u["projectSlug"].as_str().unwrap_or(slug),
                            u["floor"].as_i64().unwrap_or(2),
                            u["flatNumber"].as_i64().unwrap_or(1),
                            u["variantCode"].as_str().unwrap_or("01"),
                            u["rooms"].as_i64().unwrap_or(2),
                            u["areaSqm"].as_f64().unwrap_or(65.0),
                            u["livingSqm"].as_f64().unwrap_or(55.0),
                            u["balconySqm"].as_f64().unwrap_or(10.0),
                            u["orientation"].as_str().unwrap_or("S"),
                            u["status"].as_str().unwrap_or("AVAILABLE"),
                            u["pricePerSqmUsd"].as_i64().unwrap_or(1500),
                            u["totalPriceUsd"].as_i64().unwrap_or(97500),
                            u["officialRenderUrl"].as_str(),
                            u["officialFloorPlanUrl"].as_str(),
                            u["sketchfabEmbedUrl"].as_str(),
                        ],
                    )?;
                }
            }
        }
        tx.commit()?;
    }

    Ok(())
}

fn sign_token(email: &str, secret: &str) -> String {
    let now_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64;
    let claims = SessionClaims {
        email: email.to_string(),
        exp: now_ms + 1000 * 60 * 60 * 24 * 7,
    };
    let payload = URL_SAFE_NO_PAD.encode(serde_json::to_vec(&claims).unwrap_or_default());
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).expect("HMAC key");
    mac.update(payload.as_bytes());
    let sig = hex::encode(mac.finalize().into_bytes());
    format!("{payload}.{sig}")
}

fn verify_token(token: &str, secret: &str) -> Option<String> {
    let (payload, sig_hex) = token.split_once('.')?;
    let sig_bytes = hex::decode(sig_hex).ok()?;
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).ok()?;
    mac.update(payload.as_bytes());
    mac.verify_slice(&sig_bytes).ok()?;

    let decoded = URL_SAFE_NO_PAD.decode(payload).ok()?;
    let claims: SessionClaims = serde_json::from_slice(&decoded).ok()?;
    let now_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64;
    if claims.exp < now_ms {
        return None;
    }
    Some(claims.email)
}

fn extract_admin_email(headers: &HeaderMap, state: &AppState) -> Option<String> {
    let cookie_header = headers.get(header::COOKIE)?.to_str().ok()?;
    for part in cookie_header.split(';') {
        let trimmed = part.trim();
        if let Some(val) = trimmed.strip_prefix(&format!("{ADMIN_COOKIE_NAME}=")) {
            if let Some(email) = verify_token(val, &state.admin_secret) {
                return Some(email);
            }
        }
    }
    None
}

async fn engine_header_middleware(req: axum::extract::Request, next: Next) -> Response {
    let start = Instant::now();
    let mut res = next.run(req).await;
    let elapsed_us = start.elapsed().as_micros();
    let headers = res.headers_mut();
    headers.insert("x-powered-by-engine", HeaderValue::from_static("rust-axum"));
    if let Ok(v) = HeaderValue::from_str(&format!("{elapsed_us}us")) {
        headers.insert("x-rust-latency", v);
    }
    res
}

fn query_live_projects(conn: &Connection, state: &AppState) -> Vec<Value> {
    let mut db_map: HashMap<String, (String, String, String, i64, i64)> = HashMap::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT slug, status, delivery_condition, end_date, price_from_per_sqm_usd, sold_percentage FROM projects",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, String>(3)?,
                r.get::<_, i64>(4)?,
                r.get::<_, i64>(5)?,
            ))
        }) {
            for row in rows.flatten() {
                db_map.insert(row.0, (row.1, row.2, row.3, row.4, row.5));
            }
        }
    }

    let mut avail_map: HashMap<String, i64> = HashMap::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT project_slug, COUNT(*) FROM units WHERE status = 'AVAILABLE' GROUP BY project_slug",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?)))
        {
            for row in rows.flatten() {
                avail_map.insert(row.0, row.1);
            }
        }
    }

    state
        .catalog_projects
        .iter()
        .map(|base| {
            let mut obj = base.clone();
            if let Some(slug) = base["slug"].as_str() {
                if let Some((status, cond, end_date, price, sold)) = db_map.get(slug) {
                    obj["status"] = json!(status);
                    obj["deliveryCondition"] = json!(cond);
                    obj["endDate"] = json!(end_date);
                    obj["priceFromPerSqmUsd"] = json!(price);
                    obj["soldPercentage"] = json!(sold);
                }
                obj["availableUnits"] = json!(avail_map.get(slug).copied().unwrap_or(0));
            }
            obj
        })
        .collect()
}

fn map_unit_row(r: &rusqlite::Row<'_>, state: &AppState) -> rusqlite::Result<Value> {
    let id: String = r.get(0)?;
    let (slot, view_label) = state
        .catalog_unit_meta
        .get(&id)
        .cloned()
        .unwrap_or_else(|| {
            (
                json!({"x": 0.0, "z": 0.0, "w": 0.5, "d": 0.5}),
                json!({"en": "Tbilisi Panorama", "ka": "თბილისის პანორამა"}),
            )
        });

    let official_render: Option<String> = r.get(13)?;
    let official_fp: Option<String> = r.get(14)?;
    let sketchfab: Option<String> = r.get(15)?;

    let mut obj = json!({
        "id": id,
        "projectSlug": r.get::<_, String>(1)?,
        "floor": r.get::<_, i64>(2)?,
        "flatNumber": r.get::<_, i64>(3)?,
        "variantCode": r.get::<_, String>(4)?,
        "rooms": r.get::<_, i64>(5)?,
        "areaSqm": r.get::<_, f64>(6)?,
        "livingSqm": r.get::<_, f64>(7)?,
        "balconySqm": r.get::<_, f64>(8)?,
        "orientation": r.get::<_, String>(9)?,
        "viewLabel": view_label,
        "status": r.get::<_, String>(10)?,
        "pricePerSqmUsd": r.get::<_, i64>(11)?,
        "totalPriceUsd": r.get::<_, i64>(12)?,
        "slot": slot,
    });

    if let Some(url) = official_render {
        obj["officialRenderUrl"] = json!(url);
    }
    if let Some(url) = official_fp {
        obj["officialFloorPlanUrl"] = json!(url);
    }
    if let Some(url) = sketchfab {
        obj["sketchfabEmbedUrl"] = json!(url);
    }
    Ok(obj)
}

fn recompute_project_sold_pct(conn: &Connection, slug: &str) {
    if let Ok((total, allocated)) = conn.query_row(
        "SELECT COUNT(*), SUM(CASE WHEN status IN ('SOLD', 'RESERVED') THEN 1 ELSE 0 END)
         FROM units WHERE project_slug = ?1",
        params![slug],
        |r| Ok((r.get::<_, i64>(0)?, r.get::<_, Option<i64>>(1)?.unwrap_or(0))),
    ) {
        if total > 0 {
            let pct = ((allocated as f64 / total as f64) * 100.0).round() as i64;
            let _ = conn.execute(
                "UPDATE projects SET sold_percentage = ?1, updated_at = datetime('now') WHERE slug = ?2",
                params![pct, slug],
            );
        }
    }
}

// ================= HANDLERS =================

async fn health_handler(State(state): State<Arc<AppState>>) -> Json<Value> {
    let conn = state.db.lock().unwrap();
    let units_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM units", [], |r| r.get(0))
        .unwrap_or(0);
    let leads_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM leads", [], |r| r.get(0))
        .unwrap_or(0);

    let tigris_bucket = env::var("BUCKET_NAME").ok().filter(|s| !s.is_empty());
    let storage_engine = if tigris_bucket.is_some() {
        "sqlite-wal+litestream-tigris"
    } else {
        "sqlite-wal"
    };

    Json(json!({
        "ok": true,
        "engine": "rust-axum",
        "runtime": "tokio",
        "storageEngine": storage_engine,
        "tigrisBucket": tigris_bucket,
        "uptimeSeconds": state.started_at.elapsed().as_secs(),
        "unitsIndexed": units_count,
        "leadsStored": leads_count
    }))
}

async fn list_projects_handler(State(state): State<Arc<AppState>>) -> Json<Value> {
    let conn = state.db.lock().unwrap();
    let projects = query_live_projects(&conn, &state);
    Json(json!({ "projects": projects, "engine": "rust-axum" }))
}

async fn get_project_handler(
    Path(slug): Path<String>,
    State(state): State<Arc<AppState>>,
) -> Response {
    let conn = state.db.lock().unwrap();
    let Some(base) = state.catalog_project_map.get(&slug) else {
        return (StatusCode::NOT_FOUND, Json(json!({"error": "Project not found"}))).into_response();
    };

    let mut project = base.clone();
    if let Ok((status, cond, end_date, price, sold)) = conn.query_row(
        "SELECT status, delivery_condition, end_date, price_from_per_sqm_usd, sold_percentage FROM projects WHERE slug = ?1",
        params![slug],
        |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, i64>(3)?,
                r.get::<_, i64>(4)?,
            ))
        },
    ) {
        project["status"] = json!(status);
        project["deliveryCondition"] = json!(cond);
        project["endDate"] = json!(end_date);
        project["priceFromPerSqmUsd"] = json!(price);
        project["soldPercentage"] = json!(sold);
    }

    let mut units = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT id, project_slug, floor, flat_number, variant_code, rooms,
                area_sqm, living_sqm, balcony_sqm, orientation, status,
                price_per_sqm_usd, total_price_usd,
                official_render_url, official_floor_plan_url, sketchfab_embed_url
         FROM units WHERE project_slug = ?1 ORDER BY floor ASC, flat_number ASC",
    ) {
        if let Ok(rows) = stmt.query_map(params![slug], |r| map_unit_row(r, &state)) {
            for u in rows.flatten() {
                units.push(u);
            }
        }
    }

    let avail = units
        .iter()
        .filter(|u| u["status"].as_str() == Some("AVAILABLE"))
        .count();
    project["availableUnits"] = json!(avail);

    Json(json!({ "project": project, "units": units, "engine": "rust-axum" })).into_response()
}

async fn list_available_units_handler(State(state): State<Arc<AppState>>) -> Json<Value> {
    let conn = state.db.lock().unwrap();
    let mut units = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT u.id, u.project_slug, u.floor, u.flat_number, u.variant_code, u.rooms,
                u.area_sqm, u.living_sqm, u.balcony_sqm, u.orientation, u.status,
                u.price_per_sqm_usd, u.total_price_usd,
                u.official_render_url, u.official_floor_plan_url, u.sketchfab_embed_url
         FROM units u
         JOIN projects p ON p.slug = u.project_slug
         WHERE p.status = 'ACTIVE' AND u.status = 'AVAILABLE'
         ORDER BY u.total_price_usd ASC",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| map_unit_row(r, &state)) {
            for u in rows.flatten() {
                units.push(u);
            }
        }
    }
    Json(json!({ "units": units, "engine": "rust-axum" }))
}

async fn create_lead_handler(
    State(state): State<Arc<AppState>>,
    Json(body): Json<CreateLeadInput>,
) -> Response {
    if body.name.trim().is_empty() || body.phone.trim().is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({"error": "Name and phone number are required"})),
        )
            .into_response();
    }

    let source = if body.source.as_deref() == Some("contact") {
        "contact"
    } else {
        "concierge"
    };

    let conn = state.db.lock().unwrap();
    let res = conn.execute(
        "INSERT INTO leads (
            source, name, phone, email, message, project_slug, project_title,
            floor, flat_number, area_sqm, price_usd, plan_summary, status
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'NEW')",
        params![
            source,
            body.name.trim(),
            body.phone.trim(),
            body.email.unwrap_or_default().trim(),
            body.message.unwrap_or_default().trim(),
            body.project_slug,
            body.project_title,
            body.floor,
            body.flat_number,
            body.area_sqm,
            body.price_usd,
            body.plan_summary,
        ],
    );

    match res {
        Ok(_) => {
            let id = conn.last_insert_rowid();
            let lead = conn.query_row(
                "SELECT id, source, name, phone, email, message, project_slug, project_title,
                        floor, flat_number, area_sqm, price_usd, plan_summary, status, created_at
                 FROM leads WHERE id = ?1",
                params![id],
                |r| {
                    Ok(LeadRecord {
                        id: r.get(0)?,
                        source: r.get(1)?,
                        name: r.get(2)?,
                        phone: r.get(3)?,
                        email: r.get(4)?,
                        message: r.get(5)?,
                        project_slug: r.get(6)?,
                        project_title: r.get(7)?,
                        floor: r.get(8)?,
                        flat_number: r.get(9)?,
                        area_sqm: r.get(10)?,
                        price_usd: r.get(11)?,
                        plan_summary: r.get(12)?,
                        status: r.get(13)?,
                        created_at: r.get(14)?,
                    })
                },
            );
            match lead {
                Ok(l) => (StatusCode::CREATED, Json(json!({"ok": true, "lead": l}))).into_response(),
                Err(_) => (StatusCode::CREATED, Json(json!({"ok": true, "id": id}))).into_response(),
            }
        }
        Err(e) => {
            warn!("Failed to insert lead: {e}");
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({"error": "Failed to save lead"})),
            )
                .into_response()
        }
    }
}

async fn create_newsletter_handler(
    State(state): State<Arc<AppState>>,
    Json(body): Json<NewsletterInput>,
) -> Response {
    let email = body.email.trim().to_lowercase();
    if email.is_empty() || !email.contains('@') {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({"error": "Valid email is required"})),
        )
            .into_response();
    }
    let conn = state.db.lock().unwrap();
    let _ = conn.execute(
        "INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?1)",
        params![email],
    );
    let sub = conn.query_row(
        "SELECT id, email, created_at FROM newsletter_subscribers WHERE email = ?1",
        params![email],
        |r| {
            Ok(SubscriberRecord {
                id: r.get(0)?,
                email: r.get(1)?,
                created_at: r.get(2)?,
            })
        },
    );
    match sub {
        Ok(s) => (StatusCode::CREATED, Json(json!({"ok": true, "subscriber": s}))).into_response(),
        Err(_) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({"error": "Failed to subscribe"})),
        )
            .into_response(),
    }
}

async fn log_ai_conversation_handler(
    State(state): State<Arc<AppState>>,
    Json(body): Json<LogAiInput>,
) -> Response {
    let conn = state.db.lock().unwrap();
    let res = conn.execute(
        "INSERT INTO ai_conversations (project_slug, intent, provider, user_message, ai_reply, duration_ms)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![
            body.project_slug,
            body.intent,
            body.provider,
            body.user_message,
            body.ai_reply,
            body.duration_ms,
        ],
    );
    match res {
        Ok(_) => (
            StatusCode::CREATED,
            Json(json!({"ok": true, "id": conn.last_insert_rowid()})),
        )
            .into_response(),
        Err(e) => {
            warn!("Failed to log AI conversation: {e}");
            (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({"error": "DB write failed"})))
                .into_response()
        }
    }
}

async fn admin_auth_get(headers: HeaderMap, State(state): State<Arc<AppState>>) -> Json<Value> {
    let email = extract_admin_email(&headers, &state);
    Json(json!({
        "authenticated": email.is_some(),
        "email": email,
        "engine": "rust-axum"
    }))
}

async fn admin_auth_post(
    State(state): State<Arc<AppState>>,
    Json(body): Json<LoginInput>,
) -> Response {
    if body.email.trim().to_lowercase() != state.admin_email.to_lowercase()
        || body.password != state.admin_password
    {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({"error": "Invalid email or password"})),
        )
            .into_response();
    }

    let token = sign_token(&state.admin_email, &state.admin_secret);
    let cookie = format!(
        "{ADMIN_COOKIE_NAME}={token}; HttpOnly; SameSite=Lax; Path=/; Max-Age={}",
        60 * 60 * 24 * 7
    );

    let mut resp = Json(json!({"ok": true, "email": state.admin_email, "engine": "rust-axum"}))
        .into_response();
    if let Ok(v) = HeaderValue::from_str(&cookie) {
        resp.headers_mut().insert(header::SET_COOKIE, v);
    }
    resp
}

async fn admin_auth_delete() -> Response {
    let cookie = format!("{ADMIN_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");
    let mut resp = Json(json!({"ok": true})).into_response();
    if let Ok(v) = HeaderValue::from_str(&cookie) {
        resp.headers_mut().insert(header::SET_COOKIE, v);
    }
    resp
}

async fn admin_dashboard_handler(
    headers: HeaderMap,
    State(state): State<Arc<AppState>>,
) -> Response {
    if extract_admin_email(&headers, &state).is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }

    let conn = state.db.lock().unwrap();
    let projects = query_live_projects(&conn, &state);

    let mut leads = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT id, source, name, phone, email, message, project_slug, project_title,
                floor, flat_number, area_sqm, price_usd, plan_summary, status, created_at
         FROM leads ORDER BY id DESC LIMIT 200",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| {
            Ok(LeadRecord {
                id: r.get(0)?,
                source: r.get(1)?,
                name: r.get(2)?,
                phone: r.get(3)?,
                email: r.get(4)?,
                message: r.get(5)?,
                project_slug: r.get(6)?,
                project_title: r.get(7)?,
                floor: r.get(8)?,
                flat_number: r.get(9)?,
                area_sqm: r.get(10)?,
                price_usd: r.get(11)?,
                plan_summary: r.get(12)?,
                status: r.get(13)?,
                created_at: r.get(14)?,
            })
        }) {
            for row in rows.flatten() {
                leads.push(row);
            }
        }
    }

    let mut subscribers = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT id, email, created_at FROM newsletter_subscribers ORDER BY id DESC LIMIT 200",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| {
            Ok(SubscriberRecord {
                id: r.get(0)?,
                email: r.get(1)?,
                created_at: r.get(2)?,
            })
        }) {
            for row in rows.flatten() {
                subscribers.push(row);
            }
        }
    }

    let mut ai_logs = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT id, project_slug, intent, provider, user_message, ai_reply, duration_ms, created_at
         FROM ai_conversations ORDER BY id DESC LIMIT 100",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| {
            Ok(AIConversationRecord {
                id: r.get(0)?,
                project_slug: r.get(1)?,
                intent: r.get(2)?,
                provider: r.get(3)?,
                user_message: r.get(4)?,
                ai_reply: r.get(5)?,
                duration_ms: r.get(6)?,
                created_at: r.get(7)?,
            })
        }) {
            for row in rows.flatten() {
                ai_logs.push(row);
            }
        }
    }

    let (total_units, available_units, reserved_units, sold_units, available_value_usd): (
        i64,
        i64,
        i64,
        i64,
        i64,
    ) = conn
        .query_row(
            "SELECT
                COUNT(*),
                COALESCE(SUM(CASE WHEN status = 'AVAILABLE' THEN 1 ELSE 0 END), 0),
                COALESCE(SUM(CASE WHEN status = 'RESERVED' THEN 1 ELSE 0 END), 0),
                COALESCE(SUM(CASE WHEN status = 'SOLD' THEN 1 ELSE 0 END), 0),
                COALESCE(SUM(CASE WHEN status = 'AVAILABLE' THEN total_price_usd ELSE 0 END), 0)
             FROM units",
            [],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?)),
        )
        .unwrap_or((0, 0, 0, 0, 0));

    let new_leads_count = leads.iter().filter(|l| l.status == "NEW").count();

    Json(json!({
        "engine": "rust-axum",
        "kpis": {
            "totalUnits": total_units,
            "availableUnits": available_units,
            "reservedUnits": reserved_units,
            "soldUnits": sold_units,
            "availableValueUsd": available_value_usd,
            "newLeadsCount": new_leads_count,
            "totalLeadsCount": leads.len(),
            "subscribersCount": subscribers.len(),
            "aiRunsCount": ai_logs.len()
        },
        "projects": projects,
        "leads": leads,
        "subscribers": subscribers,
        "aiLogs": ai_logs
    }))
    .into_response()
}

async fn admin_update_unit_handler(
    headers: HeaderMap,
    Path(id): Path<String>,
    State(state): State<Arc<AppState>>,
    Json(body): Json<UpdateUnitInput>,
) -> Response {
    if extract_admin_email(&headers, &state).is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }

    let conn = state.db.lock().unwrap();
    let existing = conn.query_row(
        "SELECT project_slug, status, price_per_sqm_usd, area_sqm, sketchfab_embed_url FROM units WHERE id = ?1",
        params![id],
        |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, i64>(2)?,
                r.get::<_, f64>(3)?,
                r.get::<_, Option<String>>(4)?,
            ))
        },
    );

    let Ok((project_slug, cur_status, cur_price, cur_area, cur_sketchfab)) = existing else {
        return (StatusCode::NOT_FOUND, Json(json!({"error": "Unit not found"}))).into_response();
    };

    let next_status = body.status.unwrap_or(cur_status);
    let next_price = body.price_per_sqm_usd.unwrap_or(cur_price);
    let next_area = body.area_sqm.unwrap_or(cur_area);
    let next_total = (next_area * next_price as f64).round() as i64;
    let next_sketchfab = body.sketchfab_embed_url.unwrap_or(cur_sketchfab);

    let _ = conn.execute(
        "UPDATE units
         SET status = ?1, price_per_sqm_usd = ?2, area_sqm = ?3, total_price_usd = ?4,
             sketchfab_embed_url = ?5, updated_at = datetime('now')
         WHERE id = ?6",
        params![
            next_status,
            next_price,
            next_area,
            next_total,
            next_sketchfab,
            id
        ],
    );

    recompute_project_sold_pct(&conn, &project_slug);

    Json(json!({
        "ok": true,
        "engine": "rust-axum",
        "unit": {
            "id": id,
            "status": next_status,
            "pricePerSqmUsd": next_price,
            "totalPriceUsd": next_total
        }
    }))
    .into_response()
}

async fn admin_update_project_handler(
    headers: HeaderMap,
    Path(slug): Path<String>,
    State(state): State<Arc<AppState>>,
    Json(body): Json<UpdateProjectInput>,
) -> Response {
    if extract_admin_email(&headers, &state).is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }

    let conn = state.db.lock().unwrap();
    let existing = conn.query_row(
        "SELECT status, delivery_condition, end_date, price_from_per_sqm_usd FROM projects WHERE slug = ?1",
        params![slug],
        |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, i64>(3)?,
            ))
        },
    );

    let Ok((cur_status, cur_cond, cur_end, cur_price)) = existing else {
        return (StatusCode::NOT_FOUND, Json(json!({"error": "Project not found"})))
            .into_response();
    };

    let _ = conn.execute(
        "UPDATE projects
         SET status = ?1, delivery_condition = ?2, end_date = ?3, price_from_per_sqm_usd = ?4, updated_at = datetime('now')
         WHERE slug = ?5",
        params![
            body.status.unwrap_or(cur_status),
            body.delivery_condition.unwrap_or(cur_cond),
            body.end_date.unwrap_or(cur_end),
            body.price_from_per_sqm_usd.unwrap_or(cur_price),
            slug
        ],
    );

    Json(json!({ "ok": true, "slug": slug, "engine": "rust-axum" })).into_response()
}

async fn admin_update_lead_handler(
    headers: HeaderMap,
    Path(id): Path<i64>,
    State(state): State<Arc<AppState>>,
    Json(body): Json<UpdateLeadStatusInput>,
) -> Response {
    if extract_admin_email(&headers, &state).is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }

    let conn = state.db.lock().unwrap();
    let changed = conn
        .execute(
            "UPDATE leads SET status = ?1 WHERE id = ?2",
            params![body.status, id],
        )
        .unwrap_or(0);

    if changed == 0 {
        return (StatusCode::NOT_FOUND, Json(json!({"error": "Lead not found"}))).into_response();
    }
    Json(json!({ "ok": true, "id": id, "status": body.status })).into_response()
}

async fn admin_delete_lead_handler(
    headers: HeaderMap,
    Path(id): Path<i64>,
    State(state): State<Arc<AppState>>,
) -> Response {
    if extract_admin_email(&headers, &state).is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }
    let conn = state.db.lock().unwrap();
    let _ = conn.execute("DELETE FROM leads WHERE id = ?1", params![id]);
    Json(json!({ "ok": true })).into_response()
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            env::var("RUST_LOG").unwrap_or_else(|_| "newgroup_rust_backend=info,tower_http=info".into()),
        )
        .init();

    let catalog: CatalogFile =
        serde_json::from_str(EMBEDDED_CATALOG_JSON).expect("Valid embedded projects_catalog.json");

    let mut catalog_project_map = HashMap::new();
    for p in &catalog.projects {
        if let Some(slug) = p["slug"].as_str() {
            catalog_project_map.insert(slug.to_string(), p.clone());
        }
    }

    let mut catalog_unit_meta = HashMap::new();
    for units in catalog.units_by_project.values() {
        for u in units {
            if let Some(id) = u["id"].as_str() {
                catalog_unit_meta.insert(
                    id.to_string(),
                    (u["slot"].clone(), u["viewLabel"].clone()),
                );
            }
        }
    }

    let db_path = resolve_db_path();
    if let Some(parent) = db_path.parent() {
        let _ = fs::create_dir_all(parent);
    }

    let conn = Connection::open(&db_path).expect("Failed to open SQLite database");
    init_database(&conn, &catalog).expect("Failed to initialize SQLite schema");
    info!("Connected SQLite WAL database at {}", db_path.display());

    let state = Arc::new(AppState {
        db: Mutex::new(conn),
        catalog_projects: catalog.projects,
        catalog_project_map,
        catalog_unit_meta,
        started_at: Instant::now(),
        admin_email: env::var("ADMIN_EMAIL").unwrap_or_else(|_| "admin@newgroup.ge".into()),
        admin_password: env::var("ADMIN_PASSWORD").unwrap_or_else(|_| "NewGroup2026!".into()),
        admin_secret: env::var("ADMIN_SECRET")
            .unwrap_or_else(|_| "newgroup-tbilisi-arch-3d-secret-2026".into()),
    });

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods([Method::GET, Method::POST, Method::PATCH, Method::DELETE, Method::OPTIONS])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION, header::COOKIE]);

    let app = Router::new()
        .route("/health", get(health_handler))
        .route("/api/health", get(health_handler))
        .route("/api/projects", get(list_projects_handler))
        .route("/api/projects/{slug}", get(get_project_handler))
        .route("/api/units", get(list_available_units_handler))
        .route("/api/leads", post(create_lead_handler))
        .route("/api/newsletter", post(create_newsletter_handler))
        .route("/api/internal/ai-logs", post(log_ai_conversation_handler))
        .route(
            "/api/admin/auth",
            get(admin_auth_get)
                .post(admin_auth_post)
                .delete(admin_auth_delete),
        )
        .route("/api/admin/dashboard", get(admin_dashboard_handler))
        .route("/api/admin/units/{id}", patch(admin_update_unit_handler))
        .route("/api/admin/projects/{slug}", patch(admin_update_project_handler))
        .route(
            "/api/admin/leads/{id}",
            patch(admin_update_lead_handler).delete(admin_delete_lead_handler),
        )
        .layer(middleware::from_fn(engine_header_middleware))
        .layer(cors)
        .with_state(state);

    let port: u16 = env::var("PORT")
        .or_else(|_| env::var("RUST_BACKEND_PORT"))
        .ok()
        .and_then(|s| s.parse().ok())
        .unwrap_or(8080);
    let host_ip: [u8; 4] = if env::var("RUST_BACKEND_HOST").as_deref() == Ok("127.0.0.1") {
        [127, 0, 0, 1]
    } else {
        [0, 0, 0, 0]
    };
    let addr = SocketAddr::from((host_ip, port));
    info!("New Group Rust Axum Backend listening on http://{addr}");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind Rust server port");
    axum::serve(listener, app)
        .await
        .expect("Rust Axum server error");
}
