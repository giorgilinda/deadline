import { leaveAt, mapsUrl } from "@/proto/travel";

describe("percorso", () => {
  it("calcola l'ora di uscita", () => {
    expect(leaveAt("16:00", 25)).toEqual({ time: "15:35", dayShift: 0 });
  });

  it("passa al giorno prima se serve", () => {
    expect(leaveAt("01:00", 165)).toEqual({ time: "22:15", dayShift: -1 });
  });

  it("codifica la destinazione", () => {
    expect(mapsUrl("Parco & scuola", "walking")).toContain("destination=Parco%20%26%20scuola&travelmode=walking");
  });
});
