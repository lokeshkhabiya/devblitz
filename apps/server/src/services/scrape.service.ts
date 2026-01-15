import { Firecrawl } from "@mendable/firecrawl-js";
import { env } from "@devblitz-v1/env/server";
import { PDFParse } from "pdf-parse";

const firecrawl = new Firecrawl({
    apiKey: env.FIRECRAWL_API_KEY,
});

export const scrape = async (url: string) => {
	try {
		const result = await firecrawl.scrape(url, {
			formats: ["markdown"]
		});
		if (!result.markdown) {
			throw new Error("No markdown content returned from Firecrawl");
		}
		return result.markdown as string;
	} catch (error) {
		console.error("Error while scraping URL:", error);
		throw error;
	}
};	

export const parsePRDDocument = async (prd: Buffer) => {
	const parser = new PDFParse({ data: new Uint8Array(prd) });
	const result = await parser.getText();
	await parser.destroy();
	return result.text;
};