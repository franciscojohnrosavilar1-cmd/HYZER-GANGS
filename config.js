/* Dados e regras ajustáveis. Para expandir o mundo, acrescente regiões ou gangues aqui. */
window.HG = window.HG || {};

HG.CONFIG = {
  versao: '0.1',
  versaoCodigo: 1,            // sobe somente quando um novo APK for gerado
  chave: 'hyzer_gangs_v1',
  servidor: '',               // ex.: 'https://seu-servidor.com' (verificação, loja e atualizações)
  chavePublica: null,         // chave PÚBLICA (JWK) que confere as assinaturas do servidor
  limiteGratis: 5,
  limiteDesbloqueado: 10,
  precoKit: 20,              // 1 kit = comida e água para 1 pessoa por 1 dia
  cidadesPorRegiao: 12,
  territoriosPorCidade: 4
};

/* [nome, economia (0.7 a 1.5), descrição] - todas as regiões são fictícias */
HG.REGIOES = [
  ['Vale Boreal', 1.0, 'Portos gelados e indústrias antigas.'],
  ['Costa Aurora', 1.3, 'Turismo, luxo e muita vigilância.'],
  ['Planalto de Ferro', 0.9, 'Mineração e cidades operárias.'],
  ['Arquipélago Néon', 1.4, 'Ilhas tecnológicas que nunca dormem.'],
  ['Delta Rubro', 0.8, 'Rios, mercados flutuantes e disputas.'],
  ['Sertão Solar', 0.7, 'Longas distâncias e povo resistente.'],
  ['Serra Violeta', 1.0, 'Montanhas com rotas difíceis.'],
  ['Metrópole Zênite', 1.5, 'O centro financeiro do mundo.'],
  ['Estepes de Vidro', 0.8, 'Planícies abertas e pouca gente.'],
  ['Selva Umbra', 0.9, 'Mata densa e cidades escondidas.'],
  ['Deserto Carmim', 0.75, 'Oásis valiosos e caravanas.'],
  ['Cabo Meridiano', 1.15, 'Rota comercial entre continentes.'],
  ['Ilhas Cristal', 1.2, 'Águas claras, resorts e contrabando de histórias.'],
  ['Cordilheira Ônix', 0.9, 'Picos altos, minas fundas e cidades fortificadas.'],
  ['Savana Âmbar', 0.85, 'Rebanhos, feiras e rotas de caravana.'],
  ['Fiorde Polar', 1.1, 'Vilas pesqueiras e frotas geladas.']
];

/* [nome, sigla, personalidade] - duas por região, na ordem acima. Todas fictícias. */
HG.GANGUES = [
  ['Lobos do Gelo','LDG','cautelosa'], ['Estaleiro 9','E9','comerciante'],
  ['Maré Alta','MA','diplomatica'], ['Coroa Dourada','CD','comerciante'],
  ['Punhos de Ferro','PF','agressiva'], ['Os Mineiros','OM','cautelosa'],
  ['Circuito Zero','C0','oportunista'], ['Néon Vipers','NV','expansionista'],
  ['Garças Rubras','GR','diplomatica'], ['Corrente do Delta','CDD','oportunista'],
  ['Filhos do Sol','FDS','expansionista'], ['Carcará','CRC','agressiva'],
  ['Névoa Violeta','NVV','cautelosa'], ['Pico Negro','PN','agressiva'],
  ['Sindicato Zênite','SZ','comerciante'], ['Torre 13','T13','expansionista'],
  ['Cavaleiros de Vidro','CV','diplomatica'], ['Vento Cinza','VC','oportunista'],
  ['Panteras Umbra','PU','agressiva'], ['Raízes','RZ','diplomatica'],
  ['Escorpiões Carmim','EC','oportunista'], ['Caravana 7','C7','comerciante'],
  ['Bússola Negra','BN','expansionista'], ['Faróis','FAR','cautelosa'],
  ['Ordem do Eclipse','OE','cautelosa'], ['Legião Ônix','LO','expansionista'],
  ['Marés Negras','MN','oportunista'], ['Clã do Trovão','CT','agressiva'],
  ['Sociedade Prisma','SP','diplomatica'], ['Rota 66','R66','comerciante'],
  ['Guardiões do Farol','GF','cautelosa'], ['Quimera','QMR','oportunista']
];

/* Do topo para a base */
HG.CARGOS_NOVA = ['Líder', 'Braço Direito', 'Gerente', 'Vigia', 'Recruta'];
HG.CARGOS_EXISTENTES = [
  ['Chefe', 'Subchefe', 'Capitão', 'Soldado', 'Aspirante'],
  ['Presidente', 'Vice', 'Diretor', 'Membro', 'Novato'],
  ['Mestre', 'Conselheiro', 'Guardião', 'Irmão', 'Aprendiz']
];
/* Reputação e limite de equipe por degrau (0 = base) */
HG.REPUTACAO = [0, 40, 120, 260, 500];
HG.LIMITE_EQUIPE = [3, 5, 8, 12, 20];
HG.SALARIO = [60, 90, 130, 190, 300];

HG.NOMES = ['Alex','Bia','Caio','Duda','Enzo','Fê','Gabi','Hugo','Iris','Jota','Kai','Lia','Mika','Nico','Olga','Pietro','Rafa','Sol','Teo','Vic','Yara','Zeca'];
HG.APELIDOS = ['Sombra','Faísca','Muralha','Lince','Cometa','Bússola','Trovão','Gelo','Corvo','Pixel'];

/* Cargos predefinidos não podem ser renomeados nem excluídos */
HG.PERMISSOES = {
  recrutar: ['Recrutamento', 'recrutar custa 20% menos'],
  gerir: ['Treinamento', 'treina um integrante por dia'],
  financas: ['Abastecimento', 'compra os kits que faltarem'],
  diplomacia: ['Diplomacia', '+1 por dia nas boas relações']
};
HG.PERMISSOES_INICIAIS = [['recrutar', 'gerir', 'financas', 'diplomacia'], ['recrutar', 'gerir'], ['financas'], [], []];

/* Acontecimentos do mundo (o servidor pode enviar outros) */
HG.EVENTOS = [
  { texto: 'Festival na região: a renda extra chegou.', dinheiro: 60 },
  { texto: 'Tempestade: foi preciso gastar com reparos.', dinheiro: -40 },
  { texto: 'Boatos pela cidade aumentaram o alerta.', alerta: 8 },
  { texto: 'Semana tranquila: o alerta diminuiu.', alerta: -10 },
  { texto: 'Doação de um comerciante: 3 kits de comida e água.', kits: 3 }
];

HG.PRODUTOS = [
  { id: 'carreiras10', nome: 'Expansão de carreiras', desc: 'Até 10 carreiras. Pagamento único.', preco: 'R$ 2,10' },
  { id: 'recursos', nome: 'Recursos adicionais', desc: 'Conteúdo a definir.', preco: null },
  { id: 'beneficios', nome: 'Benefícios especiais', desc: 'Planos mensais ou anuais a definir.', preco: null },
  { id: 'conteudos', nome: 'Outros conteúdos premium', desc: 'Conteúdo a definir.', preco: null }
];

HG.METODOS = [['pix', 'Pix'], ['picpay', 'PicPay']];
