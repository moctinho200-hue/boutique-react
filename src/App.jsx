import { useEffect, useState } from "react";

const NUMERO_WHATSAPP = "2250720126197";

const produits = [
  { id: 1, nom: "Sandale cuir Hermes", prix: 25000, image: import.meta.env.BASE_URL + "hermes.jpg" },
  { id: 2, nom: "Sandale cuir Chypre", prix: 25000, image: import.meta.env.BASE_URL + "chypre.jpg" },
  { id: 3, nom: "Claquette confort", prix: 25000, image: import.meta.env.BASE_URL + "claquette.jpg" },
];

const tailles = [40, 41, 42, 43, 44, 45];

function formaterPrix(prix) {
  return prix.toLocaleString("fr-FR") + " FCFA";
}

function CarteSandale({ produit, onAjouter }) {
  const [pointure, setPointure] = useState(tailles[0]);

  return (
    <article className="carte">
      <img src={produit.image} alt={produit.nom} />
      <h2>{produit.nom}</h2>
      <p className="prix">{formaterPrix(produit.prix)}</p>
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
  const [panier, setPanier] = useState(() => {
    try {
      const sauvegarde = localStorage.getItem("panierReact");
      const donnees = sauvegarde ? JSON.parse(sauvegarde) : [];
      return Array.isArray(donnees) ? donnees : [];
    } catch (erreur) {
      return [];
    }
  });
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("panierReact", JSON.stringify(panier));
    } catch (erreur) {
      console.log("Panier non mémorisé", erreur);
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
        { id: produit.id, nom: produit.nom, prix: produit.prix, image: produit.image, pointure, quantite: 1 },
      ];
    });
    setMessage(produit.nom + " (pointure " + pointure + ") ajouté au panier.");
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

  function commander() {
    if (panier.length === 0) {
      setMessage("Ajoutez d'abord un article au panier.");
      return;
    }

    let texte = "Bonjour, je souhaite commander :\n";
    panier.forEach((a) => {
      texte +=
        "- " + a.nom + ", pointure " + a.pointure + ", quantité " + a.quantite +
        ", " + formaterPrix(a.prix * a.quantite) +
        "\n   Photo : " + window.location.origin + a.image + "\n";
    });
    texte += "Total : " + formaterPrix(total);

    const lien = "https://wa.me/" + NUMERO_WHATSAPP + "?text=" + encodeURIComponent(texte);
    window.open(lien, "_blank");
  }

  const total = panier.reduce((somme, a) => somme + a.prix * a.quantite, 0);
  const nombreArticles = panier.reduce((somme, a) => somme + a.quantite, 0);

  return (
    <main>
      <h1>Sandales pour hommes</h1>
      <p className="compteur">Panier ({nombreArticles})</p>

      <section className="catalogue">
        {produits.map((p) => (
          <CarteSandale key={p.id} produit={p} onAjouter={ajouter} />
        ))}
      </section>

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
        <button onClick={commander}>Commander sur WhatsApp</button>
        {message && <p className="message">{message}</p>}
      </section>
    </main>
  );
}

export default App;


