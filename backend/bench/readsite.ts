/* Reads a client's website with the CMS's own "Read my website" code and prints what the form would be filled with. Usage: npx tsx bench/readsite.ts <url> */
(async () => {
  const { importSite } = await import("../src/lib/siteimport");
  const r = await importSite(process.argv[2]);
  console.log(JSON.stringify({ host: r.host, pages: r.pages, color: r.color, phone: r.phone, email: r.email, address: r.address, logo: !!r.logo, images: r.images.length, notes: r.notes }, null, 1));
  console.log("----- TEXT -----\n" + r.existing);
})().catch((e) => { console.error("FAILED", (e as Error).message); process.exit(1); });
