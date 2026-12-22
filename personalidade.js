/* Personalidades: pesos que orientam as decisões */
HG.IA = HG.IA || {};
HG.IA.Personalidade = {
  tipos: {
    agressiva:     { nome: 'Agressiva', desc: 'Ataca cedo e não esquece ofensas.', treinar: 3, recrutar: 2, comerciar: 1, expandir: 2, atacar: 4, aliar: 1, traicao: 1.5, rancor: 1.5 },
    diplomatica:   { nome: 'Diplomática', desc: 'Prefere acordos e alianças.', treinar: 1, recrutar: 2, comerciar: 2, expandir: 1, atacar: 0.5, aliar: 5, traicao: 0.3, rancor: 0.7 },
    comerciante:   { nome: 'Comerciante', desc: 'Busca lucro antes de tudo.', treinar: 1, recrutar: 1, comerciar: 5, expandir: 2, atacar: 0.5, aliar: 2, traicao: 0.8, rancor: 1 },
    cautelosa:     { nome: 'Cautelosa', desc: 'Fortalece a defesa e evita riscos.', treinar: 4, recrutar: 2, comerciar: 2, expandir: 1, atacar: 0.5, aliar: 2, traicao: 0.5, rancor: 1 },
    expansionista: { nome: 'Expansionista', desc: 'Quer o mapa inteiro.', treinar: 2, recrutar: 3, comerciar: 1, expandir: 5, atacar: 2, aliar: 1, traicao: 1.2, rancor: 1 },
    oportunista:   { nome: 'Oportunista', desc: 'Ataca quem está fraco.', treinar: 2, recrutar: 2, comerciar: 3, expandir: 2, atacar: 2.5, aliar: 1.5, traicao: 2.5, rancor: 1.2 }
  }
};
