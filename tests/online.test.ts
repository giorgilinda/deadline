import { looksOnline } from "@/proto/plan";

const event = (place: string) => ({ id: "1", title: "30 Days of AI", date: "2027-01-04", place });

describe("looksOnline", () => {
  it("un link come luogo è online, un link a una mappa no", () => {
    expect(looksOnline(event("https://basefloor.com/series/tgxbcky"))).toBe(true);
    expect(looksOnline(event("https://maps.app.goo.gl/abc"))).toBe(false);
    expect(looksOnline(event("Via Roma 12"))).toBe(false);
  });
});
