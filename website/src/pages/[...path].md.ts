// Every documentation page as plain Markdown, at its own address with .md after it.
import type { APIRoute } from 'astro';
import { docs, markdownOf } from '../lib/docs.ts';
import { urlOf } from '../lib/nav.ts';

export const getStaticPaths = () => docs.map((doc) => ({ params: { path: urlOf(doc.id).slice(1) }, props: { doc } }));
export const GET: APIRoute = ({ props }) => new Response(markdownOf(props.doc), { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
