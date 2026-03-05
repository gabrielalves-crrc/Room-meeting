document.addEventListener('DOMContentLoaded', function() {
    // Elementos
    const dataSelector = document.getElementById('data-selector');
    const modal = document.getElementById('modal-reserva');
    const formReserva = document.getElementById('form-reserva');
    const toast = document.getElementById('toast');
    const salaInfoPanel = document.getElementById('sala-info-panel');
    const btnReservarSala = document.getElementById('btn-reservar-sala');
    const proximasReservas = document.getElementById('proximas-reservas');
    const reservasLista = document.getElementById('reservas-lista');
    
    // Salas reserváveis (excluindo fixas)
    const salasReservaveis = document.querySelectorAll('.sala-card:not(.fixed):not(.server)');
    
    // Salas fixas
    const salasFixas = document.querySelectorAll('.sala-card.fixed, .sala-card.server');
    
    // Variáveis
    let reservas = [];
    let salaSelecionada = null;
    let dataAtual = dataSelector.value;
    
    // Atualizar data atual
    document.getElementById('data-atual').textContent = formatarData(dataAtual);
    
    // Inicializar com dados mock
    carregarReservasMock();
    
    // Event listeners para salas reserváveis
    salasReservaveis.forEach(sala => {
        sala.addEventListener('click', function() {
            selecionarSala(this);
        });
    });
    
    // Salas fixas não são clicáveis
    salasFixas.forEach(sala => {
        sala.style.cursor = 'not-allowed';
        sala.setAttribute('title', 'Sala não disponível para reserva');
    });
    
    // Botão reservar
    btnReservarSala.addEventListener('click', function() {
        if (salaSelecionada) {
            const nomeSala = salaSelecionada.dataset.sala;
            abrirModalReserva(nomeSala);
        } else {
            mostrarToast('Selecione uma sala primeiro!', 'error');
        }
    });
    
    // Mudança de data
    dataSelector.addEventListener('change', function() {
        dataAtual = this.value;
        document.getElementById('data-atual').textContent = formatarData(dataAtual);
        carregarReservasMock();
        atualizarStatusSalas();
    });
    
    // Filtros
    document.getElementById('filter-todas').addEventListener('change', aplicarFiltros);
    document.getElementById('filter-disponiveis').addEventListener('change', aplicarFiltros);
    document.getElementById('filter-projetor').addEventListener('change', aplicarFiltros);
    
    // Modal
    document.querySelector('.close').addEventListener('click', fecharModal);
    window.addEventListener('click', (e) => {
        if (e.target === modal) fecharModal();
    });
    
    // Form submit
    formReserva.addEventListener('submit', function(e) {
        e.preventDefault();
        criarReserva();
    });
    
    // Funções
    function selecionarSala(sala) {
        // Remover seleção anterior
        salasReservaveis.forEach(s => s.classList.remove('selecionada'));
        
        // Selecionar nova sala
        sala.classList.add('selecionada');
        salaSelecionada = sala;
        
        // Atualizar painel
        const nome = sala.dataset.sala;
        const capacidade = sala.dataset.capacidade || 'N/A';
        const equipamentos = sala.dataset.equipamentos || 'Nenhum';
        const setor = sala.dataset.setor;
        const bandeira = setor === 'brasil' ? '🇧🇷' : '🇨🇳';
        
        document.getElementById('sala-info-nome').textContent = `Sala ${nome} ${bandeira}`;
        document.getElementById('sala-info-capacidade').textContent = `${capacidade} pessoas`;
        document.getElementById('sala-info-equipamentos').textContent = formatarEquipamentos(equipamentos);
        
        const status = verificarStatusSala(nome);
        document.getElementById('sala-info-status').textContent = status.text;
        
        salaInfoPanel.style.display = 'block';
    }
    
    function verificarStatusSala(nomeSala) {
        const agora = new Date();
        const horaAtual = agora.getHours().toString().padStart(2, '0') + ':00';
        
        const reservadaAgora = reservas.some(r => 
            r.sala_nome === nomeSala && 
            r.data === dataAtual &&
            r.hora_inicio <= horaAtual &&
            r.hora_fim > horaAtual
        );
        
        if (reservadaAgora) return { text: 'Em uso agora', class: 'in-use' };
        
        const temReservaHoje = reservas.some(r => 
            r.sala_nome === nomeSala && r.data === dataAtual
        );
        
        if (temReservaHoje) return { text: 'Reservada hoje', class: 'reserved' };
        
        return { text: 'Disponível', class: 'available' };
    }
    
    function atualizarStatusSalas() {
        salasReservaveis.forEach(sala => {
            const nome = sala.dataset.sala;
            const status = verificarStatusSala(nome);
            
            sala.classList.remove('reserved', 'in-use');
            
            if (status.text === 'Em uso agora') {
                sala.classList.add('in-use');
                sala.querySelector('.sala-status').textContent = 'Em uso agora';
                sala.querySelector('.sala-status').className = 'sala-status in-use';
            } else if (status.text === 'Reservada hoje') {
                sala.classList.add('reserved');
                sala.querySelector('.sala-status').textContent = 'Reservada hoje';
                sala.querySelector('.sala-status').className = 'sala-status reserved';
            } else {
                sala.querySelector('.sala-status').textContent = 'Disponível';
                sala.querySelector('.sala-status').className = 'sala-status available';
            }
        });
    }
    
    function carregarReservasMock() {
        reservas = [
            {
                id: 1,
                sala_nome: 'A1',
                titulo: 'Reunião de Planejamento',
                hora_inicio: '09:00',
                hora_fim: '10:30',
                usuario_nome: 'João Silva',
                data: dataAtual
            },
            {
                id: 2,
                sala_nome: 'B1',
                titulo: 'Daily China',
                hora_inicio: '10:00',
                hora_fim: '11:00',
                usuario_nome: 'Maria Santos',
                data: dataAtual
            },
            {
                id: 3,
                sala_nome: 'A3',
                titulo: 'Apresentação',
                hora_inicio: '14:00',
                hora_fim: '15:30',
                usuario_nome: 'Carlos Oliveira',
                data: dataAtual
            }
        ];
        
        atualizarProximasReservas();
        atualizarListaReservas();
        atualizarStatusSalas();
    }
    
    function atualizarProximasReservas() {
        if (reservas.length === 0) {
            proximasReservas.innerHTML = '<div class="loading">Nenhuma reserva</div>';
            return;
        }
        
        let html = '';
        reservas.slice(0, 3).forEach(r => {
            html += `
                <div class="reservation-mini">
                    <div class="sala">Sala ${r.sala_nome}</div>
                    <div class="horario">${r.hora_inicio} - ${r.hora_fim}</div>
                </div>
            `;
        });
        
        proximasReservas.innerHTML = html;
    }
    
    function atualizarListaReservas() {
        if (reservas.length === 0) {
            reservasLista.innerHTML = '<div class="loading">Nenhuma reserva hoje</div>';
            return;
        }
        
        let html = '';
        reservas.forEach(r => {
            html += `
                <div class="reserva-card">
                    <div class="sala-nome">Sala ${r.sala_nome}</div>
                    <div class="titulo">${r.titulo}</div>
                    <div class="horario">
                        <i class="far fa-clock"></i> ${r.hora_inicio} - ${r.hora_fim}
                    </div>
                    <div class="usuario">
                        <i class="far fa-user"></i> ${r.usuario_nome}
                    </div>
                    <button class="btn-cancelar" onclick="cancelarReserva(${r.id})">
                        <i class="fas fa-times"></i> Cancelar
                    </button>
                </div>
            `;
        });
        
        reservasLista.innerHTML = html;
    }
    
    function abrirModalReserva(nomeSala) {
        const sala = Array.from(salasReservaveis).find(s => s.dataset.sala === nomeSala);
        if (!sala) return;
        
        document.getElementById('reserva-sala-id').value = nomeSala;
        document.getElementById('reserva-sala-nome').textContent = `Sala ${nomeSala}`;
        document.getElementById('reserva-data').value = dataAtual;
        
        gerarHorariosDisponiveis(nomeSala);
        
        modal.style.display = 'block';
    }
    
    function gerarHorariosDisponiveis(salaNome) {
        const selectInicio = document.getElementById('reserva-hora-inicio');
        const selectFim = document.getElementById('reserva-hora-fim');
        
        selectInicio.innerHTML = '<option value="">Selecione</option>';
        selectFim.innerHTML = '<option value="">Selecione</option>';
        
        const reservasSala = reservas.filter(r => 
            r.sala_nome === salaNome && r.data === dataAtual
        );
        
        for (let i = 8; i <= 18; i++) {
            const horaInicio = i.toString().padStart(2, '0') + ':00';
            const horaFim = (i + 1).toString().padStart(2, '0') + ':00';
            
            const disponivel = !reservasSala.some(r => 
                r.hora_inicio <= horaInicio && r.hora_fim > horaInicio
            );
            
            if (disponivel) {
                const optionInicio = document.createElement('option');
                optionInicio.value = horaInicio;
                optionInicio.textContent = horaInicio;
                selectInicio.appendChild(optionInicio);
                
                const optionFim = document.createElement('option');
                optionFim.value = horaFim;
                optionFim.textContent = horaFim;
                selectFim.appendChild(optionFim);
            }
        }
    }
    
    function criarReserva() {
        const formData = new FormData(formReserva);
        
        const novaReserva = {
            id: reservas.length + 1,
            sala_nome: formData.get('sala_id'),
            titulo: formData.get('titulo'),
            hora_inicio: formData.get('hora_inicio'),
            hora_fim: formData.get('hora_fim'),
            usuario_nome: 'Admin',
            data: formData.get('data')
        };
        
        // Verificar disponibilidade
        const conflito = reservas.some(r => 
            r.sala_nome === novaReserva.sala_nome &&
            r.data === novaReserva.data &&
            r.hora_inicio === novaReserva.hora_inicio
        );
        
        if (conflito) {
            mostrarToast('Horário indisponível!', 'error');
            return;
        }
        
        reservas.push(novaReserva);
        mostrarToast('Reserva criada com sucesso!');
        fecharModal();
        
        atualizarProximasReservas();
        atualizarListaReservas();
        atualizarStatusSalas();
    }
    
    window.cancelarReserva = function(id) {
        if (!confirm('Cancelar reserva?')) return;
        
        reservas = reservas.filter(r => r.id !== id);
        mostrarToast('Reserva cancelada!');
        
        atualizarProximasReservas();
        atualizarListaReservas();
        atualizarStatusSalas();
    };
    
    function aplicarFiltros() {
        const filtroTodas = document.getElementById('filter-todas').checked;
        const filtroDisponiveis = document.getElementById('filter-disponiveis').checked;
        const filtroProjetor = document.getElementById('filter-projetor').checked;
        
        salasReservaveis.forEach(sala => {
            let mostrar = true;
            
            if (!filtroTodas) {
                if (filtroDisponiveis) {
                    const status = verificarStatusSala(sala.dataset.sala);
                    mostrar = mostrar && status.text === 'Disponível';
                }
                
                if (filtroProjetor) {
                    mostrar = mostrar && sala.dataset.equipamentos?.includes('projetor');
                }
            }
            
            sala.style.display = mostrar ? 'block' : 'none';
        });
    }
    
    function fecharModal() {
        modal.style.display = 'none';
        formReserva.reset();
    }
    
    function mostrarToast(msg, tipo = 'success') {
        toast.textContent = msg;
        toast.className = `toast ${tipo}`;
        toast.style.display = 'block';
        
        setTimeout(() => {
            toast.style.display = 'none';
        }, 3000);
    }
    
    function formatarData(data) {
        return new Date(data).toLocaleDateString('pt-BR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
    
    function formatarEquipamentos(eq) {
        const mapa = {
            'projetor': 'Projetor',
            'tv': 'TV',
            'quadro': 'Quadro',
            'videoconferencia': 'VC'
        };
        return eq.split(',').map(e => mapa[e.trim()] || e.trim()).join(', ');
    }
});