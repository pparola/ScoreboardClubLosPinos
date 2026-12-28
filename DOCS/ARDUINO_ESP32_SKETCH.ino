/*
 * Scoreboard Club Los Pinos — Firmware de Referencia para Tablero Electrónico LED
 * Compatible con: ESP32 (recomendado) y ESP8266
 * Dependencias (Library Manager de Arduino IDE):
 *   - ArduinoJson (v7.x) by Benoit Blanchon
 *
 * Qué hace este sketch:
 *   1. Consulta GET https://lospinos-vivo.web.app/api/board/<BOARD_ID> cada 2 segundos.
 *   2. Parsea el JSON plano (< 384 bytes) sin saturar la RAM del microcontrolador.
 *   3. Solo redibuja el display LED cuando cambia `seq` o el segundo del reloj.
 *   4. Si se corta el WiFi, continúa contando el reloj localmente usando `clockSec` + `clockRunning`.
 *   5. Opcionalmente reenvía una trama compacta por Serial (UART) si usás un Arduino Uno/Mega
 *      como controlador físico de los módulos LED / 7 segmentos.
 *
 * Autor original: Pablo Parola — Club Los Pinos (Licencia MIT)
 */

#if defined(ESP32)
  #include <WiFi.h>
  #include <HTTPClient.h>
  #include <WiFiClientSecure.h>
#elif defined(ESP8266)
  #include <ESP8266WiFi.h>
  #include <ESP8266HTTPClient.h>
  #include <WiFiClientSecureBearSSL.h>
#endif

#include <ArduinoJson.h>

// ===================== CONFIGURACIÓN DEL CLUB =====================
const char* WIFI_SSID     = "TU_WIFI_DEL_CLUB";
const char* WIFI_PASSWORD = "TU_PASSWORD_WIFI";

// ID fijo del tablero creado en /admin (ej: "cancha-principal" o "cancha-hockey")
const char* BOARD_ID      = "cancha-principal";
const char* API_BASE_URL  = "https://lospinos-vivo.web.app/api/board/";

const unsigned long POLL_INTERVAL_MS = 2000; // Consultar cada 2 segundos
// ==================================================================

struct BoardState {
  bool active = false;
  String sport = "";
  String category = "";
  String status = "idle";
  String period = "";
  String homeName = "LOS PINOS";
  String awayName = "";
  int homeScore = 0;
  int awayScore = 0;
  int clockSec = 0;
  bool clockRunning = false;
  int homeYellow = 0;
  int awayYellow = 0;
  int homeRed = 0;
  int awayRed = 0;
  long seq = -1;
};

BoardState currentBoard;
unsigned long lastPollMs = 0;
unsigned long lastLocalTickMs = 0;
int lastRenderedSec = -1;
long lastRenderedSeq = -2;

String formatClockMMSS(int totalSec) {
  if (totalSec < 0) totalSec = 0;
  int mm = totalSec / 60;
  int ss = totalSec % 60;
  char buf[8];
  snprintf(buf, sizeof(buf), "%02d:%02d", mm, ss);
  return String(buf);
}

/**
 * CONECTÁ ACÁ TU DRIVER LED (HUB75 / P10 / MAX7219 / 7 Segmentos / Serial hacia Arduino Uno).
 * Esta función solo se ejecuta cuando cambia algún dato o avanza el reloj.
 */
void renderScoreboard(const BoardState& st) {
  String clockStr = formatClockMMSS(st.clockSec);

  // Salida legible por Monitor Serie / puente UART hacia Arduino Uno/Mega:
  // Formato trama UART: LED|active|period|homeName|homeScore|awayName|awayScore|MM:SS|hY|aY|hR|aR
  Serial.printf(
    "LED|%d|%s|%s|%d|%s|%d|%s|%d|%d|%d|%d\n",
    st.active ? 1 : 0,
    st.period.c_str(),
    st.homeName.c_str(),
    st.homeScore,
    st.awayName.c_str(),
    st.awayScore,
    clockStr.c_str(),
    st.homeYellow,
    st.awayYellow,
    st.homeRed,
    st.awayRed
  );
}

bool fetchBoardFromApi() {
  if (WiFi.status() != WL_CONNECTED) return false;

  String url = String(API_BASE_URL) + String(BOARD_ID);
  WiFiClientSecure client;
  // Para producción podés fijar el Root CA de Google Trust Services (ISRG/GTS).
  client.setInsecure();

  HTTPClient http;
  http.setTimeout(3500);
  if (!http.begin(client, url)) {
    return false;
  }

  int httpCode = http.GET();
  if (httpCode != 200) {
    Serial.printf("[API] HTTP error: %d\n", httpCode);
    http.end();
    return false;
  }

  String body = http.getString();
  http.end();

  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, body);
  if (err) {
    Serial.printf("[JSON] Parse error: %s\n", err.c_str());
    return false;
  }

  currentBoard.active       = doc["active"] | false;
  currentBoard.sport        = String((const char*)(doc["sport"] | ""));
  currentBoard.category     = String((const char*)(doc["category"] | ""));
  currentBoard.status       = String((const char*)(doc["status"] | "idle"));
  currentBoard.period       = String((const char*)(doc["period"] | ""));
  currentBoard.homeName     = String((const char*)(doc["homeName"] | "LOS PINOS"));
  currentBoard.awayName     = String((const char*)(doc["awayName"] | ""));
  currentBoard.homeScore    = doc["homeScore"] | 0;
  currentBoard.awayScore    = doc["awayScore"] | 0;
  currentBoard.clockSec     = doc["clockSec"] | 0;
  currentBoard.clockRunning = doc["clockRunning"] | false;
  currentBoard.homeYellow   = doc["homeYellow"] | 0;
  currentBoard.awayYellow   = doc["awayYellow"] | 0;
  currentBoard.homeRed      = doc["homeRed"] | 0;
  currentBoard.awayRed      = doc["awayRed"] | 0;
  currentBoard.seq          = doc["seq"] | 0;

  lastLocalTickMs = millis();
  return true;
}

void ensureWifiConnected() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[WiFi] Conectando");
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 12000) {
    delay(300);
    Serial.print(".");
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[WiFi] Conectado! IP: %s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\n[WiFi] Sin conexión; el reloj seguirá corriendo localmente.");
  }
}

void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println("\n=== Scoreboard Club Los Pinos (ESP32/ESP8266) ===");
  ensureWifiConnected();
  fetchBoardFromApi();
  renderScoreboard(currentBoard);
  lastRenderedSeq = currentBoard.seq;
  lastRenderedSec = currentBoard.clockSec;
}

void loop() {
  unsigned long now = millis();

  // 1. Avance autónomo del reloj cada 1 segundo (resiste microcortes de WiFi)
  if (currentBoard.clockRunning && (now - lastLocalTickMs >= 1000)) {
    lastLocalTickMs += 1000;
    currentBoard.clockSec += 1;
  }

  // 2. Sincronización periódica con la API del club
  if (now - lastPollMs >= POLL_INTERVAL_MS) {
    lastPollMs = now;
    if (WiFi.status() != WL_CONNECTED) {
      ensureWifiConnected();
    }
    fetchBoardFromApi();
  }

  // 3. Redibujar el tablero LED solo si cambió el evento (`seq`) o el segundo del reloj
  if (currentBoard.seq != lastRenderedSeq || currentBoard.clockSec != lastRenderedSec) {
    lastRenderedSeq = currentBoard.seq;
    lastRenderedSec = currentBoard.clockSec;
    renderScoreboard(currentBoard);
  }
}
