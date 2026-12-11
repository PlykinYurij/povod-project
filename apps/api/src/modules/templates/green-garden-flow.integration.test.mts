import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { expect, test, vi } from "vitest";
import { verifyDatabaseTarget } from "../../../../../scripts/database-safety.mjs";
import { csrfHeaders, TEST_ORIGIN } from "../../../tests/auth-client.mjs";
import type { ProjectDto } from "../projects/project.dto.js";
import type { ResumeReceiptDto } from "../publication/resume-project.dto.js";
import type { GuestPublicationDto } from "../publication/guest-publication.dto.js";
import type { TemplateCatalogDto } from "./template-catalog.dto.js";

const require = createRequire(import.meta.url);
const {
  createApplication,
}: typeof import("../../create-application.js") = require("../../../dist/create-application.js");
const {
  createDatabaseClient,
}: typeof import("../../database/create-database-client.js") = require("../../../dist/database/create-database-client.js");
const {
  SessionService,
}: typeof import("../identity/session.service.js") = require("../../../dist/modules/identity/session.service.js");

const {
  PhotoStorage, photoRenditionKey,
}: typeof import("../media/photo-storage.js") = require("../../../dist/modules/media/photo-storage.js");

const {
  requestRateKey,
}: typeof import("../requests/request-digests.js") = require("../../../dist/modules/requests/request-digests.js");

test.each(["green-garden-v1", "romantic-v1", "watercolor-roses-v1", "warm-portrait-v1"] as const)("%s saves and reopens its fields, publishes and accepts a guest reply", async (version) => {
  const url = process.env.POVOD_TEST_DATABASE_URL!;
  await verifyDatabaseTarget(url, "test", process.env.POVOD_TEST_DATABASE);
  vi.stubEnv("WEB_ORIGIN", TEST_ORIGIN);
  vi.stubEnv("PUBLIC_INVITATION_BASE_DOMAIN", "invitations.example.test");
  vi.stubEnv("RSVP_RATE_SECRET", "ab".repeat(32));
  const rateSecret = randomBytes(32);
  vi.stubEnv("SERVICE_REQUEST_RATE_SECRET", rateSecret.toString("hex"));
  const contactPhone = "+1556" + String(randomInt(10000000)).padStart(7, "0");
  const db = createDatabaseClient(url);
  const app = await createApplication();
  const users: string[] = [];
  let projectId: string | undefined;
  let assistedProjectId: string | undefined;
  let requestId: string | undefined;
  let publicationRequestId: string | undefined;
  const templateId = version.slice(0, -3);
  let originalPrice: { priceMinor: number | null; priceVersion: number } | undefined;
  try {
    await app.listen(0, "127.0.0.1");
    const origin = await app.getUrl();
    async function session(role: "USER" | "ADMIN") {
      const { id } = await db.user.create({
        data: {
          email: `${randomUUID()}@example.test`,
          passwordHash: "synthetic-unused",
          role,
        },
      });
      users.push(id);
      const token = await db.$transaction((tx) =>
        app.get(SessionService).create(tx, id),
      );
      return csrfHeaders(origin, `povod-session=${token}`);
    }
    const admin = await session("ADMIN");
    const owner = version === "green-garden-v1" ? admin : await session("USER");
    const stranger = await session("USER");
    function write(
      path: string,
      method: string,
      body: unknown,
      headers: Record<string, string> = owner,
    ) {
      return fetch(origin + path, {
        method,
        headers: {
          ...headers,
          Origin: TEST_ORIGIN,
          "Content-Type": "application/json",
          "Idempotency-Key": randomUUID(),
        },
        body: JSON.stringify(body),
      });
    }
    const catalog = (await (
      await fetch(origin + "/api/v1/templates?category=wedding")
    ).json()) as TemplateCatalogDto;
    expect(
      catalog.items.find((item) => item.templateVersionId === version),
    ).toMatchObject({ categoryId: "wedding" });
    const created = await write("/api/v1/projects", "POST", {
      templateVersionId: version,
      title: version + " QA",
    });
    expect(created.status).toBe(201);
    const draft = (await created.json()) as ProjectDto;
    projectId = draft.id;
    const path = `/api/v1/projects/${projectId}`;
    const portrait = "blocks" in draft.content ? draft.content : null;
    const coverPhoto = portrait && await db.projectPhoto.create({
      data: {
        projectId,
        status: "READY",
        mime: "image/png",
        width: 10,
        height: 20,
        byteSize: 10,
        uploadKeyHash: randomUUID(),
        sha256: "a".repeat(64),
        renditionToken: randomUUID(),
        renderWidth: 10,
        renderHeight: 20,
      },
    });
    const content = {
      ...draft.content,
      locale: "en",
      firstName: "Anna",
      secondName: "Alex",
      date: "2027-07-17",
      greeting: "Dear friends",
      message: "Come celebrate with us.",
      schedule: [{ time: "15:30", description: "Ceremony in the garden" }],
      ...(version === "green-garden-v1"
        ? { gifts: "Your presence is enough.", dressText: "Garden colours", palette: ["#006633", "#f0e2d0"], photo: { mediaId: null, alt: "" } }
        : version === "watercolor-roses-v1"
          ? { dressCode: "Pastel", palette: ["#ffe0e0"], venueName: "Rose Garden", venueAddress: "1 Garden Lane", venueNote: "Use the south gate" }
          : coverPhoto
            ? { dressCode: "Pastel", photo: { mediaId: coverPhoto.id, alt: "Portrait" },
                contacts: [{ name: "Organizer", phone: "+1 (555) 000-1234" }] }
            : { gifts: "Your presence is enough.", ceremony: "At 15:30", venue: "The Garden", dressCode: "Pastel", transfer: "Bus at 14:30", signoff: "See you soon" }),
    };
    const input = {
      title: draft.title,
      content,
      expectedRevision: draft.revision,
    };
    expect(
      (await write(path + "/draft", "PATCH", input, stranger)).status,
    ).toBe(404);
    const saved = await write(path + "/draft", "PATCH", input);
    expect(saved.status).toBe(200);
    expect((await write(path + "/draft", "PATCH", input)).status).toBe(409);
    const reopened = (await (
      await fetch(origin + path, { headers: owner })
    ).json()) as ProjectDto;
    expect(reopened.content).toEqual(content);
    if (version !== "green-garden-v1") {
      const where = { id: templateId };
      originalPrice = await db.template.findUniqueOrThrow({
        where,
        select: { priceMinor: true, priceVersion: true },
      });
      const { priceVersion } = await db.template.update({
        where,
        data: { priceMinor: 240000, priceVersion: { increment: 1 } },
      });
      const submitted = await write("/api/v1/publication-requests", "POST", {
        projectId,
        expectedRevision: reopened.revision,
        expectedPriceVersion: priceVersion,
        contactName: "Synthetic Romantic owner",
        phone: contactPhone,
        contactChannel: "TELEGRAM",
        contactValue: "@synthetic",
        privacyConsent: true,
      });
      expect(submitted.status).toBe(201);
      const request = await db.serviceRequest.findFirstOrThrow({ where: { projectId } });
      publicationRequestId = request.id;
      const published = await write(
        `/api/v1/admin/requests/${request.id}/publish`,
        "POST",
        {
          expectedRequestVersion: request.requestVersion,
          expectedProjectRevision: reopened.revision,
          expectedPriceVersion: priceVersion,
          slug: `${templateId}-${randomUUID()}`,
        },
        admin,
      );
      expect(published.status).toBe(201);
    } else {
      const published = await write(
        `/api/v1/admin/projects/${projectId}/publish`,
        "POST",
        { expectedProjectRevision: reopened.revision },
      );
      expect(published.status).toBe(200);
    }
    const publication = await db.publication.findUniqueOrThrow({
      where: { projectId },
    });
    const guestPath = `/api/v1/public/invitations/by-address/${publication.slug}`;
    const guest = await fetch(origin + guestPath);
    expect(guest.status).toBe(200);
    expect(guest.headers.get("set-cookie")).toBeNull();
    const snapshot = (await guest.json()) as GuestPublicationDto;
    expect(snapshot).toMatchObject({
      content: coverPhoto ? { ...content, photo: { mediaId: snapshot.snapshotId, alt: "Portrait" } } : content,
      templateVersionId: version,
      rsvp: { schema: "garden-v1" },
    });
    expect(snapshot.cover).toEqual(coverPhoto ? { width: 10, height: 20 } : null);
    if (coverPhoto) {
      expect((await fetch(origin + guestPath + "/cover/" + coverPhoto.id)).status).toBe(404);
      const photoStorage = app.get(PhotoStorage);
      const bytes = Buffer.from("synthetic photo");
      const readObject = vi.spyOn(photoStorage, "readObject").mockResolvedValue(bytes);
      try {
        const response = await fetch(origin + guestPath + "/cover/" + snapshot.snapshotId);
        expect(response.status).toBe(200);
        expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);
        expect(readObject).toHaveBeenCalledWith(
          photoRenditionKey(projectId, coverPhoto.id, coverPhoto.renditionToken!, "display"),
        );
      } finally {
        readObject.mockRestore();
      }
    }
    const reply = await write(
      guestPath + "/rsvp",
      "POST",
      {
        formVersionId: snapshot.rsvp?.formVersionId,
        name: "Synthetic Guest",
        attendance: "yes",
        companions: 1,
      },
      {},
    );
    expect(reply.status).toBe(201);
    expect(
      await db.rsvpResponse.count({ where: { publicationId: publication.id } }),
    ).toBe(1);

    if (portrait) {
      const current = async () => (await (await fetch(origin + path, { headers: owner })).json()) as ProjectDto;
      const guestFormPath = guestPath + "/rsvp";
      let revision = reopened.revision;
      let publicationVersion = publication.version;
      for (const enabled of [false, true]) {
        const removed = await write(
          `/api/v1/admin/projects/${projectId}/unpublish`, "POST",
          { expectedProjectRevision: revision, expectedPublicationVersion: publicationVersion, mode: "PAUSE_PERIOD", reason: "Synthetic toggle" },
          admin,
        );
        expect(removed.status).toBe(200);
        const saved = await write(path + "/draft", "PATCH", {
          title: reopened.title,
          expectedRevision: revision,
          content: {
            ...content,
            dressMenNote: "private men note",
            dressNote: "private general note",
            gifts: "private gifts",
            giftsNote: "private gift note",
            venueName: "private venue",
            venueAddress: "private address",
            venueNote: "private venue note",
            rsvpNote: "optional RSVP note",
            blocks: { welcome: false, calendar: false, dress: false, gifts: false, schedule: false, venue: false, rsvp: enabled, contacts: false },
            schedule: [{ time: "", description: "" }],
          },
        });
        expect(saved.status).toBe(200);
        const persisted = await current();
        expect(persisted.content).toMatchObject({
          contacts: [{ name: "Organizer", phone: "+1 (555) 000-1234" }],
          schedule: [{ time: "", description: "" }],
        });
        revision = persisted.revision;
        const resumed = await write(
          `/api/v1/admin/projects/${projectId}/resume`, "POST",
          { expectedProjectRevision: revision, expectedPublicationVersion: publicationVersion + 1 },
          admin,
        );
        expect(resumed.status).toBe(200);
        publicationVersion = ((await resumed.json()) as ResumeReceiptDto).publicationVersion;
        const updated = (await (await fetch(origin + guestPath)).json()) as GuestPublicationDto;
        expect(updated.content).toMatchObject({
          blocks: { rsvp: enabled },
          greeting: "", message: "", dressCode: "", dressMenNote: "", dressNote: "",
          paletteWomen: [], paletteMen: [], gifts: "", giftsNote: "", schedule: [],
          venueName: "", venueAddress: "", venueNote: "", contacts: [],
          rsvpNote: enabled ? "optional RSVP note" : "",
        });
        const stored = await db.publicationSnapshot.findUniqueOrThrow({ where: { id: updated.snapshotId } });
        expect(stored.content).toEqual(persisted.content);
        expect((await fetch(origin + guestFormPath)).status).toBe(enabled ? 200 : 404);
        expect(updated.rsvp?.formVersionId ?? null).toBe(enabled ? updated.snapshotId : null);
        const guestReply = await write(guestFormPath, "POST", {
          formVersionId: updated.snapshotId, name: "Synthetic Guest", attendance: "yes", companions: 1,
        }, {});
        expect(guestReply.status).toBe(enabled ? 201 : 404);
      }
    }
    const request = await db.serviceRequest.create({
      data: {
        kind: "ASSISTANCE",
        contactName: "Synthetic client",
        phone: "+15550001233",
        contactChannel: "VK",
        contactValue: "synthetic-client",
        creationKeyHash: randomUUID(),
        creationPayloadHash: randomUUID(),
        consentVersion: "synthetic",
        consentAt: new Date(),
      },
    });
    requestId = request.id;
    const assistedPath = `/api/v1/admin/requests/${requestId}/project`;
    const assistedInput = {
      templateVersionId: version,
      title: "Assisted Garden QA",
      expectedRequestVersion: request.requestVersion,
    };
    expect(
      (await write(assistedPath, "POST", assistedInput, stranger)).status,
    ).toBe(403);
    const assistedResponse = await write(assistedPath, "POST", assistedInput, admin);
    expect(assistedResponse.status).toBe(200);
    const assisted = (await assistedResponse.json()) as ProjectDto;
    assistedProjectId = assisted.id;
    const assistedSaved = await write(assistedPath + "/draft", "PATCH", {
      title: assisted.title,
      expectedRevision: assisted.revision,
      content: coverPhoto ? { ...content, photo: { mediaId: null, alt: "Portrait" } } : content,
    }, admin);
    expect(assistedSaved.status).toBe(200);
    expect(((await assistedSaved.json()) as ProjectDto).content).toEqual(
      coverPhoto ? { ...content, photo: { mediaId: null, alt: "Portrait" } } : content,
    );
    expect(
      (
        await fetch(origin + `/api/v1/projects/${assistedProjectId}`, {
          headers: owner,
        })
      ).status,
    ).toBe(404);
  } finally {
    await app.close();
    try {
      if (originalPrice) {
        await db.template.update({ where: { id: templateId }, data: originalPrice });
        await db.serviceRequestRateLimit.deleteMany({
          where: { key: { in: [
            requestRateKey(rateSecret, "ip", "127.0.0.1"),
            requestRateKey(rateSecret, "phone", contactPhone),
          ] } },
        });
      }
      if (requestId) {
        await db.serviceRequest.delete({ where: { id: requestId } });
      }
      if (assistedProjectId) {
        await db.project.delete({ where: { id: assistedProjectId } });
      }
      if (projectId) {
        const publication = await db.publication.findUnique({
          where: { projectId },
        });
        if (publication) {
          const publicationId = publication.id;
          await db.rsvpResponse.deleteMany({ where: { publicationId } });
          await db.publicationUnpublishReceipt.deleteMany({ where: { publicationId } });
          await db.publicationResumeReceipt.deleteMany({ where: { publicationId } });
          await db.publicationReceipt.deleteMany({ where: { publicationId } });
          await db.publicationSnapshot.deleteMany({ where: { publicationId } });
          await db.publication.delete({ where: { id: publicationId } });
        }
        if (publicationRequestId) await db.serviceRequest.delete({ where: { id: publicationRequestId } });
        await db.projectPhoto.deleteMany({ where: { projectId } });
        await db.project.delete({ where: { id: projectId } });
      }
      await db.user.deleteMany({ where: { id: { in: users } } });
    } finally {
      await db.$disconnect();
      vi.unstubAllEnvs();
    }
  }
});
