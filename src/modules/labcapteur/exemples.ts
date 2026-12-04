// Programmes d'exemple affichés dans le module (à copier dans l'IDE Arduino ou l'éditeur micro:bit).
export const ARDUINO = `// Envoie toutes les 500 ms : temps (s) ; tension sur A0 (V)
void setup() {
  Serial.begin(9600);
}

void loop() {
  float t = millis() / 1000.0;
  float u = analogRead(A0) * 5.0 / 1023.0;
  Serial.print(t, 2);
  Serial.print(";");
  Serial.println(u, 3);   // point décimal : 1.234
  delay(500);
}`;

export const MICROBIT = `# Envoie une ligne par seconde : température (°C), lumière (0 à 255)
from microbit import *

while True:
    print(str(temperature()) + "," + str(display.read_light_level()))
    sleep(1000)`;
