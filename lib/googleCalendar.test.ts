import { describe, expect, it } from "vitest";
import { getGoogleCalendarUrl } from "./googleCalendar";

describe("getGoogleCalendar", () => {
    it("puts the job and client details into a Google Calendar link", () => {
        const job = {
            title: "Kitchen remodel",
            description: "Replace cabinets and countertops",
        };

        const client = {
            name: "Jordan Smith",
            address: "123 Main Street",
        };

        const url = new URL(getGoogleCalendarUrl(job, client));

        expect(url.origin).toBe("https://calendar.google.com");
        expect(url.searchParams.get("text")).toBe(
            "Kitchen remodel - Jordan Smith",
        );
        expect(url.searchParams.get("details")).toContain(
            "Replace cabinets and countertops",
        );
        expect(url.searchParams.get("details")).toContain("Client: Jordan Smith");
        expect(url.searchParams.get("location")).toBe("123 Main Street");

        // The user will choose the date and times in Google Calendar.
        expect(url.searchParams.has("dates")).toBe(false);
    });
});