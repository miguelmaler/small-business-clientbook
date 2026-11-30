export function getGoogleCalendarUrl(
    job: { title: string; description: string | null },
    client: { name: string; address: string },
): string {
    const params = new URLSearchParams({
        text: `${job.title} - ${client.name}`,
        details: [
            job.description,
            `Client: ${client.name}`,
        ].filter(Boolean).join("\n"),
        location: client.address,
    });

    return `https://calendar.google.com/calendar/r/eventedit?${params}`;
}