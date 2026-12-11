import { getStore, connectLambda } from "@netlify/blobs";
export async function handler(event) {
  connectLambda(event);
  const {payload} = JSON.parse(event.body);
  if (payload.form_name !== "enquiry") return {statusCode:204};
  const {id, data} = payload;
  await getStore("enquiries").setJSON(id, {id,name:data.name,email:data.email,country:data.country,specialty:data.specialty,created:payload.created_at},{onlyIfNew:true});
  return {statusCode:204};
}
