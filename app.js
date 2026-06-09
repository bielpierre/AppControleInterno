import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, push, onValue, remove, update } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// 🔴 ATENÇÃO: COLOQUE AQUI OS SEUS DADOS REAIS DO SEU FIREBASE CONSOLE 🔴
const firebaseConfig = {
    apiKey: "AIzaSyD9X8yZV5v1X1X1X1X1X1X1X1X1X1X1X1X",
    authDomain: "seu-projeto.firebaseapp.com",
    databaseURL: "https://controle-e-agendamento-default-rtdb.firebaseio.com/",
    projectId: "seu-projeto",
    storageBucket: "seu-projeto.appspot.com",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:1234567890123456789012"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Referências na nuvem
const agendamentosRef = ref(db, 'agendamentos');
const lembretesRef = ref(db, 'lembretes');
const calendarioRef = ref(db, 'calendario');

// Seletores do HTML
const formAgendamento = document.getElementById('formAgendamento');
const idInput = document.getElementById('agendamentoId');
const btnSalvar = document.getElementById('btnSalvarAgendamento');
const listaContainer = document.getElementById('listaAgendamentos');
const tabelaHistorico = document.getElementById('tabelaHistorico');
let dadosParaPdf = [];

const formLembrete = document.getElementById('formLembrete');
const listaLembretes = document.getElementById('listaLembretes');

const formCalendario = document.getElementById('formCalendario');
const listaCalendario = document.getElementById('listaCalendario');

// Objeto global temporário para guardar os dados brutos recebidos da nuvem (usado na edição)
let dicionarioAgendamentos = {};

// Sistema de Troca de Abas em Escopo Global
window.mudarAba = function(abaId) {
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    
    const abaAlvo = document.getElementById(abaId);
    if(abaAlvo) abaAlvo.classList.add('active');
    document.getElementById(`btn-${abaId}`).classList.add('active');
}

// --- LOGÍSTICA DE AGENDAMENTOS (SALVAR / ATUALIZAR) ---
formAgendamento.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const idExistente = idInput.value;
    const dataBr = document.getElementById('dataTransporte').value.split('-').reverse().join('/');
    
    const dadosForm = {
        morador: document.getElementById('morador').value,
        telefone: document.getElementById('telefone').value,
        motorista: document.getElementById('motorista').value,
        data: dataBr,
        rawDate: document.getElementById('dataTransporte').value, // Guardamos o formato original para edição posterior
        saida: document.getElementById('saida').value,
        consulta: document.getElementById('consulta').value,
        acompanhante: document.getElementById('acompanhante').value || "Nenhum",
        busca: document.getElementById('busca').value,
        endereco: document.getElementById('endereco').value,
        observacoes: document.getElementById('observacoes').value || "Sem observações"
    };
    
    if (idExistente) {
        // MODO EDIÇÃO: Atualiza o registro existente
        const itemRef = ref(db, `agendamentos/${idExistente}`);
        update(itemRef, dadosForm)
            .then(() => {
                alert('Agendamento atualizado com sucesso!');
                finalizarFormulario();
            });
    } else {
        // MODO NOVO: Cria um registro do zero
        push(agendamentosRef, dadosForm)
            .then(() => {
                alert('Agendamento salvo com sucesso!');
                finalizarFormulario();
            });
    }
});

function finalizarFormulario() {
    formAgendamento.reset();
    idInput.value = ""; // Limpa o ID de edição
    btnSalvar.innerText = "Gravar na Nuvem";
    btnSalvar.style.backgroundColor = "var(--accent)";
    window.mudarAba('agenda-dia');
}

// Renderizar lista de viagens da nuvem
onValue(agendamentosRef, (snapshot) => {
    listaContainer.innerHTML = '';
    tabelaHistorico.innerHTML = '';
    dadosParaPdf = [];
    dicionarioAgendamentos = snapshot.val() || {};

    if(!snapshot.exists()) {
        listaContainer.innerHTML = '<p style="text-align:center; color:#64748b; padding:20px;">Nenhuma viagem ativa.</p>';
        return;
    }

    Object.keys(dicionarioAgendamentos).forEach(key => {
        const item = dicionarioAgendamentos[key];
        dadosParaPdf.push(item);
        
        const linkOrigem = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.busca)}`;
        const linkDestino = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.endereco)}`;

        listaContainer.innerHTML += `
            <div class="item-card">
                <button class="btn-action-delete" data-id="${key}" data-type="agenda">Apagar</button>
                <button class="btn-action-delete" data-id="${key}" style="background-color: #e2e8f0; color: #334155; margin-right: 6px;">Editar</button>
                
                <h3>📅 Data: ${item.data} | 👤 Paciente: ${item.morador}</h3>
                <p><strong>👥 Acompanhante:</strong> ${item.acompanhante}</p>
                <p><strong>📞 Contato:</strong> <a href="tel:${item.telefone}">${item.telefone}</a></p>
                <p><strong>🚗 Condutor:</strong> ${item.motorista}</p>
                <p><strong>⏱️ Saída:</strong> ${item.saida} • 🏥 <strong>Consulta:</strong> ${item.consulta}</p>
                <p><strong>🏠 Embarque:</strong> ${item.busca}</p>
                <p><strong>📍 Destino:</strong> ${item.endereco}</p>
                <p style="background:#f1f5f9; padding:8px; border-radius:6px; margin-top:8px;"><strong>📝 Obs:</strong> ${item.observacoes}</p>
                <div class="btn-group-layout">
                    <a href="${linkOrigem}" target="_blank" class="btn-action btn-action-gps">🗺️ GPS: Buscar</a>
                    <a href="${linkDestino}" target="_blank" class="btn-action btn-action-gps" style="background:#f3e8ff; color:#6b21a8;">🏥 GPS: Levar</a>
                </div>
            </div>
        `;

        tabelaHistorico.innerHTML += `
            <tr>
                <td>${item.data}</td>
                <td><strong>${item.morador}</strong><br>${item.telefone}</td>
                <td>${item.acompanhante}</td>
                <td>Motorista: ${item.motorista}<br>Saída: ${item.saida} | Cons: ${item.consulta}</td>
                <td>Origem: ${item.busca}<br>Destino: ${item.endereco}</td>
                <td>${item.observacoes}</td>
            </tr>
        `;
    });
    vincularEventosDeInteracao();
});

// --- QUADRO DE LEMBRETES ---
formLembrete.addEventListener('submit', (e) => {
    e.preventDefault();
    const novoLembrete = {
        autor: document.getElementById('lembreteAutor').value,
        texto: document.getElementById('lembreteTexto').value,
        nivel: document.getElementById('lembreteNivel').value,
        timestamp: new Date().toLocaleString('pt-BR')
    };
    push(lembretesRef, novoLembrete);
    formLembrete.reset();
    alert('Lembrete fixado no mural!');
});

onValue(lembretesRef, (snapshot) => {
    listaLembretes.innerHTML = '';
    const dados = snapshot.val();
    if(!dados) {
        listaLembretes.innerHTML = '<p style="text-align:center; color:#64748b;">Mural de lembretes vazio.</p>';
        return;
    }
    Object.keys(dados).forEach(key => {
        const item = dados[key];
        listaLembretes.innerHTML += `
            <div class="item-card" style="border-left-color: ${item.nivel === 'alta' ? 'var(--danger)' : item.nivel === 'media' ? 'var(--warning)' : 'var(--success)'}">
                <button class="btn-action-delete" data-id="${key}" data-type="lembrete">Remover</button>
                <span class="badge badge-${item.nivel}">${item.nivel}</span>
                <h3>📌 ${item.autor}</h3>
                <p style="margin-top:10px; font-style:italic;">"${item.texto}"</p>
                <p class="item-card-meta">Postado em: ${item.timestamp}</p>
            </div>
        `;
    });
    vincularEventosDeInteracao();
});

// --- CALENDÁRIO MUNICIPAL ---
formCalendario.addEventListener('submit', (e) => {
    e.preventDefault();
    const dataFormatada = document.getElementById('calData').value.split('-').reverse().join('/');
    const novoEvento = {
        data: dataFormatada,
        titulo: document.getElementById('calTitulo').value,
        tipo: document.getElementById('calTipo').value
    };
    push(calendarioRef, novoEvento);
    formCalendario.reset();
    alert('Data salva no calendário!');
});

onValue(calendarioRef, (snapshot) => {
    listaCalendario.innerHTML = '';
    const dados = snapshot.val();
    if(!dados) {
        listaCalendario.innerHTML = '<p style="text-align:center; color:#64748b;">Nenhum evento registrado.</p>';
        return;
    }
    Object.keys(dados).forEach(key => {
        const item = dados[key];
        listaCalendario.innerHTML += `
            <div class="item-card" style="border-left-color: var(--primary)">
                <button class="btn-action-delete" data-id="${key}" data-type="calendario">Excluir</button>
                <h3>📅 ${item.data} - ${item.titulo}</h3>
                <p class="item-card-meta">Categoria: <strong>${item.tipo}</strong></p>
            </div>
        `;
    });
    vincularEventosDeInteracao();
});

// --- CAPTURA DE BOTÕES (APAGAR / EDICAO) ---
function vincularEventosDeInteracao() {
    // Gerencia botões de Apagar/Remover
    document.querySelectorAll('.btn-action-delete').forEach(btn => {
        if (btn.innerText === "Apagar" || btn.innerText === "Remover" || btn.innerText === "Excluir") {
            // Remove ouvintes antigos clonando o botão
            const novoBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(novoBtn, btn);
            
            novoBtn.addEventListener('click', function() {
                const id = this.getAttribute('data-id');
                const tipo = this.getAttribute('data-type');
                
                if(confirm("Deseja deletar este registro permanentemente?")) {
                    if(tipo === 'agenda') remove(ref(db, `agendamentos/${id}`));
                    if(tipo === 'lembrete') remove(ref(db, `lembretes/${id}`));
                    if(tipo === 'calendario') remove(ref(db, `calendario/${id}`));
                }
            });
        } 
        // Gerencia botões de Editar
        else if (btn.innerText === "Editar") {
            const novoBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(novoBtn, btn);

            novoBtn.addEventListener('click', function() {
                const id = this.getAttribute('data-id');
                const dadosItem = dicionarioAgendamentos[id];
                
                if (dadosItem) {
                    // Preenche o formulário com os dados armazenados na nuvem
                    idInput.value = id;
                    document.getElementById('morador').value = dadosItem.morador;
                    document.getElementById('telefone').value = dadosItem.telefone;
                    document.getElementById('motorista').value = dadosItem.motorista;
                    document.getElementById('dataTransporte').value = dadosItem.rawDate || "";
                    document.getElementById('saida').value = dadosItem.saida;
                    document.getElementById('consulta').value = dadosItem.consulta;
                    document.getElementById('acompanhante').value = dadosItem.acompanhante === "Nenhum" ? "" : dadosItem.acompanhante;
                    document.getElementById('busca').value = dadosItem.busca;
                    document.getElementById('endereco').value = dadosItem.endereco;
                    document.getElementById('observacoes').value = dadosItem.observacoes === "Sem observações" ? "" : dadosItem.observacoes;

                    // Ajusta o botão visualmente para indicar a edição
                    btnSalvar.innerText = "⚠️ Atualizar Agendamento";
                    btnSalvar.style.backgroundColor = "var(--warning)";

                    // Redireciona a tela do usuário para a aba do Formulário
                    window.mudarAba('novo-agendamento');
                }
            });
        }
    });
}

// --- CONTROLE DE EXPORTAÇÃO PDF ---
document.getElementById('btnBaixarPDF').addEventListener('click', () => {
    if(dadosParaPdf.length === 0) { alert('Não há relatórios para exportar.'); return; }
    
    const frame = document.getElementById('conteudoPDF');
    document.getElementById('pdfData').innerText = new Date().toLocaleString('pt-BR');
    frame.style.display = 'block';
    
    const opcoes = {
        margin: 10,
        filename: 'Relatorio_Controle_Interno.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    };

    html2pdf().set(opcoes).from(frame).save().then(() => {
        frame.style.display = 'none';
    });
});