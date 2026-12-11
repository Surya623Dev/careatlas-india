import { getStore } from "@netlify/blobs";

export default async function(request) {
  const { payload } = await request.json();
  if ((payload.form_name ?? payload.form?.name) !== "enquiry") return new Response(null, {status:204});
  const { id, data } = payload;
  await getStore("enquiries").setJSON(id, {
    id, name:data.name, email:data.email, country:data.country,
    specialty:data.specialty, created:payload.created_at
  }, {onlyIfNew:true});
  return new Response(null, {status:204});
}
