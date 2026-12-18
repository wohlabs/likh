// Routes all likh API traffic (axios + direct fetch calls) to the in-memory mock.
// Enabled only when EXPO_PUBLIC_MOCK=1 in a dev build — see services/AxiosInstance.tsx.
import type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { AxiosError } from "axios";
import { handle, setFetchImpl } from "./handlers";

const LATENCY_MS = 250; // small delay so loading states are visible while designing

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function installMocks(api: AxiosInstance, apiUrl: string)
{
	console.info("[likh] Mock mode ON: no server needed, data resets on reload.");

	api.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> =>
	{
		await wait(LATENCY_MS);
		const base = config.url ?? "";
		const params = new URLSearchParams(
			Object.entries(config.params ?? {}).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]),
		).toString();
		const url = params ? `${base}${base.includes("?") ? "&" : "?"}${params}` : base;
		const res = await handle(config.method ?? "get", url, config.data);
		const response: AxiosResponse = {
			data: res.data,
			status: res.status,
			statusText: String(res.status),
			headers: { ...res.headers, get: (k: string) => res.headers?.[k.toLowerCase()] } as any,
			config,
		};
		if (res.status >= 400)
		{
			throw new AxiosError(`Mock ${res.status}`, String(res.status), config, undefined, response);
		}
		return response;
	};

	const realFetch = globalThis.fetch.bind(globalThis);
	setFetchImpl(realFetch);

	globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
	{
		const href = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
		if (!href.startsWith(apiUrl)) return realFetch(input, init);

		await wait(LATENCY_MS);
		const res = await handle(init?.method ?? "GET", href.slice(apiUrl.length) || "/", init?.body);
		const body = res.data === undefined ? null : typeof res.data === "string" ? res.data : JSON.stringify(res.data);
		return new Response(res.status === 204 ? null : body, {
			status: res.status,
			headers: { "content-type": "application/json", ...res.headers },
		});
	}) as typeof fetch;
}
