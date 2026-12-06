import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const NUMERO_WHATSAPP = "2250720126197";

function formaterPrix(prix) {
  return prix.toLocaleString("fr-FR") + " FCFA";
}

function CarteSandale({ produit, onAjouter }) {
  const tailles = produit.sizes && produit.sizes.length > 0 ? produit.sizes : [40, 41, 42, 43, 44, 45];
  const [pointure, setPointure] = useState(tailles[0]);

  return (
    <article className="carte">
      <img src={produit.image_url} alt={produit.name} loading="lazy" />
      <h2>{produit.name}</h2>
      <p className="prix">{formaterPrix(produit.price)}</p>
      <label>
        Pointure :{" "}
        <select value={pointure} onChange={(e) => setPointure(Number(e.target.value))}>
          {tailles.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </label>
      <br />
      <button onClick={() => onAjouter(produit, pointure)}>Ajouter au panier</button>
    </article>
  );
}

function App() {
  const [modeles, setModeles] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [nomClient, setNomClient] = useState("");
  const [telClient, setTelClient] = useState("");

  const [panier, setPanier] = useState(() => {
    try {
      const sauvegarde = localStorage.getItem("panierReact2");
      const donnees = sauvegarde ? JSON.parse(sauvegarde) : [];
      return Array.isArray(donnees) ? donnees : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    async function charger() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .order("id");

      if (error) {
        console.log(error);
        setErreur("Impossible de charger les modèles pour le moment.");
      } else {
        setModeles(data);
      }
      setChargement(false);
    }
    charger();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("panierReact2", JSON.stringify(panier));
    } catch (e) {
      console.log("Panier non mémorisé", e);
    }
  }, [panier]);

  function ajouter(produit, pointure) {
    setPanier((actuel) => {
      const existant = actuel.find((a) => a.id === produit.id && a.pointure === pointure);
      if (existant) {
        return actuel.map((a) => (a === existant ? { ...a, quantite: a.quantite + 1 } : a));
      }
      return [
        ...actuel,
        {
          id: produit.id,
          nom: produit.name,
          prix: produit.price,
          image: produit.image_url,
          pointure,
          quantite: 1,
        },
      ];
    });
    setMessage(produit.name + " (pointure " + pointure + ") ajouté au panier.");
  }

  function changerQuantite(position, difference) {
    setPanier((actuel) =>
      actuel
        .map((a, i) => (i === position ? { ...a, quantite: a.quantite + difference } : a))
        .filter((a) => a.quantite > 0)
    );
  }

  function retirer(position) {
    setPanier((actuel) => actuel.filter((_, i) => i !== position));
  }

  const total = panier.reduce((somme, a) => somme + a.prix * a.quantite, 0);
  const nombreArticles = panier.reduce((somme, a) => somme + a.quantite, 0);

  function commander() {
    if (panier.length === 0) {
      setMessage("Ajoutez d'abord un article au panier.");
      return;
    }

    if (nomClient.trim() === "" || telClient.trim() === "") {
      setMessage("Indiquez votre nom et votre numéro de téléphone avant de commander.");
      return;
    }

    supabase
      .from("orders")
      .insert({
        customer_name: nomClient.trim(),
        customer_phone: telClient.trim(),
        items: panier,
        total: total,
      })
      .then(({ error }) => {
        if (error) {
          console.log("Commande non enregistrée", error);
        }
      });

    let texte = "Bonjour, je suis " + nomClient.trim() + " (" + telClient.trim() + "), je souhaite commander :\n";
    panier.forEach((a) => {
      texte +=
        "- " + a.nom + ", pointure " + a.pointure + ", quantité " + a.quantite +
        ", " + formaterPrix(a.prix * a.quantite) +
        "\n   Photo : " + a.image + "\n";
    });
    texte += "Total : " + formaterPrix(total);

    const lien = "https://wa.me/" + NUMERO_WHATSAPP + "?text=" + encodeURIComponent(texte);
    window.open(lien, "_blank");
  }

  const avecBoite = modeles.filter((m) => m.packaging === "boite");
  const enHousse = modeles.filter((m) => m.packaging === "housse");

  return (
    <main>
      <h1>Sandales pour hommes</h1>
      <p className="compteur">Panier ({nombreArticles})</p>

      {chargement && <p className="compteur">Chargement des modèles...</p>}
      {erreur && <p className="compteur">{erreur}</p>}

      {avecBoite.length > 0 && (
        <>
          <h2 className="titre-section">Livrées avec boîte</h2>
          <section className="catalogue">
            {avecBoite.map((p) => (
              <CarteSandale key={p.id} produit={p} onAjouter={ajouter} />
            ))}
          </section>
        </>
      )}

      {enHousse.length > 0 && (
        <>
          <h2 className="titre-section">Sandales à 17 000 FCFA (livrées en housse, sans boîte)</h2>
          <section className="catalogue catalogue-housse">
            {enHousse.map((p) => (
              <CarteSandale key={p.id} produit={p} onAjouter={ajouter} />
            ))}
          </section>
        </>
      )}

      <section className="panier">
        <h2>Mon panier</h2>
        {panier.length === 0 && <p>Votre panier est vide.</p>}
        <ul>
          {panier.map((a, i) => (
            <li key={a.id + "-" + a.pointure}>
              {a.nom} - pointure {a.pointure} - {formaterPrix(a.prix)} x {a.quantite}{" "}
              <button className="retirer" onClick={() => changerQuantite(i, -1)}>-</button>
              <button className="retirer" onClick={() => changerQuantite(i, 1)}>+</button>
              <button className="retirer" onClick={() => retirer(i)}>Retirer</button>
            </li>
          ))}
        </ul>
        <p>Total : <strong>{formaterPrix(total)}</strong></p>
        <div className="formulaire">
          <input type="text" placeholder="Votre nom" value={nomClient} onChange={(e) => setNomClient(e.target.value)} />
          <input type="tel" placeholder="Votre numéro de téléphone" value={telClient} onChange={(e) => setTelClient(e.target.value)} />
          <p className="note">Vos informations servent uniquement à traiter votre commande.</p>
        </div>
        <button onClick={commander}>Commander sur WhatsApp</button>
        {message && <p className="message">{message}</p>}
      </section>
    </main>
  );
}

export default App;




