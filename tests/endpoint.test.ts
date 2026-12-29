import { isPushEndpoint } from "@/proto/endpoint";

describe("isPushEndpoint", () => {
  it("accetta i servizi di notifica dei browser", () => {
    for (const host of ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com", "wns2-par02p.notify.windows.com"]) {
      expect(isPushEndpoint(`https://${host}/send/abc`)).toBe(true);
    }
  });

  it("rifiuta ogni altro indirizzo", () => {
    for (const endpoint of [
      "http://fcm.googleapis.com/x",
      "https://example.com/x",
      "https://fcm.googleapis.com.example.com/x",
      "https://evilpush.apple.com/x",
      "https://fcm.googleapis.com:8443/x",
      "https://fcm.googleapis.com@127.0.0.1/x",
      "non un indirizzo",
      undefined,
    ]) {
      expect(isPushEndpoint(endpoint)).toBe(false);
    }
  });
});
