// Firebase de mentira para os testes de tela: guarda tudo em window.__db (nada sai do navegador de teste)
(function () {
  const db = window.__db || (window.__db = {});
  window.__gravacoes = [];
  const user = { uid: "u1", email: "marlonvalquiria20@gmail.com", displayName: "Val", photoURL: null, getIdToken: async () => "token-de-teste" };
  const docRef = (nome) => ({
    get: async () => ({ exists: nome in db, data: () => JSON.parse(JSON.stringify(db[nome])) }),
    set: async (v) => { db[nome] = JSON.parse(JSON.stringify(v)); window.__gravacoes.push(nome); },
  });
  const fs = { collection: () => ({ doc: () => ({ collection: () => ({ doc: docRef }) }) }) };
  const authObj = { currentUser: user, onAuthStateChanged(cb) { setTimeout(() => cb(user), 30); }, signOut: async () => {} };
  const auth = () => authObj;
  auth.GoogleAuthProvider = function () { this.addScope = () => {}; this.setCustomParameters = () => {}; };
  window.firebase = { apps: [], initializeApp() { this.apps.push(1); }, auth, firestore: () => fs };
})();
