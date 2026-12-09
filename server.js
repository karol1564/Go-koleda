const express = require("express");
const path = require("path");
const OpenAI = require("openai");
const app = express();
app.use(express.json({limit:"25kb"}));
app.use(express.static(path.join(__dirname,"public")));

app.get("/api/health", (_req,res)=>res.json({ok:true,app:"Go Kolęda"}));

app.post("/api/chat", async (req,res)=>{
  const message=String(req.body?.message||"").trim();
  const history=Array.isArray(req.body?.history)?req.body.history.slice(-8):[];
  if(!message||message.length>2000) return res.status(400).json({error:"Wpisz wiadomość (maks. 2000 znaków)."});
  if(!process.env.OPENAI_API_KEY) return res.status(503).json({error:"Czat AI nie jest jeszcze skonfigurowany. Administrator musi dodać klucz API w ustawieniach hostingu."});
  try {
    const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const safeHistory=history.filter(x=>x&&["user","assistant"].includes(x.role)&&typeof x.content==="string")
      .map(x=>({role:x.role,content:x.content.slice(0,2000)}));
    const result=await client.chat.completions.create({
      model:process.env.OPENAI_MODEL||"gpt-4.1-mini",
      messages:[
        {role:"system",content:"Jesteś asystentem portalu Go Kolęda parafii Matki Bożej Wspomożenia Wiernych w Dobczycach. Odpowiadaj po polsku, jasno i uprzejmie. Pomagaj w obsłudze strony i wyjaśniaj organizację kolędy. Nie wymyślaj terminów, adresów ani informacji parafialnych. Jeśli czegoś nie wiesz, powiedz to i skieruj do oficjalnych ogłoszeń parafialnych. Nie udawaj dostępu do aktualnego internetu."},
        ...safeHistory,{role:"user",content:message}
      ],
      max_tokens:500
    });
    res.json({answer:result.choices[0]?.message?.content||"Nie udało się przygotować odpowiedzi."});
  } catch(err) {
    console.error("AI error:",err.message);
    res.status(500).json({error:"Wystąpił błąd czatu AI. Spróbuj ponownie później."});
  }
});
app.get("*",(_req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
const port=process.env.PORT||3000;
app.listen(port,()=>console.log(`Go Kolęda działa na porcie ${port}`));
