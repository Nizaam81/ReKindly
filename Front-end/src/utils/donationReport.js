const reportColumns = [
  "Donation ID",
  "Requested At",
  "Donor",
  "Community Partner",
  "Partner Type",
  "Status",
  "Category",
  "Item Type",
  "Quantity",
  "Condition",
  "Pickup City",
  "Pickup State",
  "Pickup Country",
  "Preferred Pickup Date",
  "Scheduled Pickup Date",
  "Time Slot",
  "Collected At",
  "Recipient Confirmed At",
  "Handoff Completed At",
  "Declined At",
  "Status Note",
  "Satisfaction Rating",
  "Public Feedback",
];

const csvCell = (value) => {
  const text = value == null ? "" : String(value);
  const safeText = /^[=+\-@]/.test(text.trimStart())
    ? `'${text}`
    : text;
  return `"${safeText.replace(/"/g, '""')}"`;
};

const dateCell = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) {
    throw new Error("A donation report contains an invalid date.");
  }
  return date.toISOString();
};

export const buildDonationReportCsv = (donations, collectionRequests) => {
  const requestsByDonationId = new Map(
    collectionRequests.flatMap((request) => {
      const donationId = request.donation?._id || request.donation;
      return donationId ? [[String(donationId), request]] : [];
    }),
  );
  const rows = donations.flatMap((donation) => {
    const request = requestsByDonationId.get(String(donation._id));
    const items = donation.items?.length ? donation.items : [null];
    return items.map((item) => [
      donation._id,
      dateCell(donation.createdAt),
      donation.donor?.fullName,
      donation.beneficiary?.name,
      donation.beneficiary?.type,
      donation.status,
      item?.category,
      item?.itemType,
      item?.quantity,
      item?.condition,
      donation.location?.city,
      donation.location?.state,
      donation.location?.country,
      dateCell(request?.preferredDate),
      dateCell(request?.scheduledDate),
      request?.timeSlot,
      dateCell(request?.collectedAt),
      dateCell(request?.receivedAt),
      dateCell(request?.completedAt),
      dateCell(request?.declinedAt),
      request?.statusNote,
      donation.review?.rating,
      donation.review?.comment,
    ]);
  });

  return [reportColumns, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
};

export const downloadCsv = (csv, filename) => {
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
