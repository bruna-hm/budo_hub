import { lerToken } from "./token.js";

const API_URL = 'http://localhost:8000'

export async function chamarApi(path, options = {}) {
 const url = `${API_URL}${path}` 
  const headers = new Headers(options.headers);
  const token = lerToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    let detail = null;
    try {
      const corpo = await response.json();
      detail = corpo.detail;
  } catch {
  }
  const erro =  new Error(`HTTP error! status: ${response.status}`)
  erro.status = response.status;
  erro.detail = detail;
  throw erro;
  }
  if (response.status == 204) {
    return null;
  }
  return await response.json();   
}