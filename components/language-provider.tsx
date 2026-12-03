'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type CraftDeskLanguage = 'en-US' | 'es' | 'pt' | 'fr' | 'it' | 'ja';

const preferenceKey = 'craftdesk-account-preferences';
const languages: CraftDeskLanguage[] = ['en-US', 'es', 'pt', 'fr', 'it', 'ja'];

// English is the source text used by the existing screens; keep translations here so
// routes that render server or client components share one persisted language choice.
const copy: Record<string, Partial<Record<CraftDeskLanguage, string>>> = {
  'Dashboard': { es: 'Panel', pt: 'Painel', fr: 'Tableau de bord', it: 'Dashboard', ja: 'ダッシュボード' },
  'Clients': { es: 'Clientes', pt: 'Clientes', fr: 'Clients', it: 'Clienti', ja: '顧客' },
  'Settings': { es: 'Configuración', pt: 'Configurações', fr: 'Paramètres', it: 'Impostazioni', ja: '設定' },
  'Profile': { es: 'Perfil', pt: 'Perfil', fr: 'Profil', it: 'Profilo', ja: 'プロフィール' },
  'Account settings': { es: 'Configuración de la cuenta', pt: 'Configurações da conta', fr: 'Paramètres du compte', it: 'Impostazioni account', ja: 'アカウント設定' },
  'Theme': { es: 'Tema', pt: 'Tema', fr: 'Thème', it: 'Tema', ja: 'テーマ' },
  'FAQ': { es: 'Ayuda', pt: 'Ajuda', fr: 'FAQ', it: 'FAQ', ja: 'よくある質問' },
  'Frequently asked questions': { es: 'Preguntas frecuentes', pt: 'Perguntas frequentes', fr: 'Questions fréquentes', it: 'Domande frequenti', ja: 'よくある質問' },
  'Find quick answers for clients, jobs, billing, and your workspace.': { es: 'Encuentra respuestas rápidas sobre clientes, trabajos, cobros y tu espacio de trabajo.', pt: 'Encontre respostas rápidas sobre clientes, trabalhos, cobranças e seu espaço de trabalho.', fr: 'Trouvez rapidement des réponses sur les clients, les travaux, la facturation et votre espace de travail.', it: 'Trova risposte rapide su clienti, lavori, fatturazione e spazio di lavoro.', ja: '顧客、仕事、請求、ワークスペースに関する質問への回答をご案内します。' },
  'Help center': { es: 'Centro de ayuda', pt: 'Central de ajuda', fr: 'Centre d’aide', it: 'Centro assistenza', ja: 'ヘルプセンター' },
  'Help for your day-to-day work': { es: 'Ayuda para tu trabajo diario', pt: 'Ajuda para o seu trabalho diário', fr: 'Aide pour votre travail au quotidien', it: 'Aiuto per il lavoro di ogni giorno', ja: '日々の仕事に役立つ情報' },
  'Video guide': { es: 'Guía en video', pt: 'Guia em vídeo', fr: 'Guide vidéo', it: 'Guida video', ja: '動画ガイド' },
  'Your first day with CraftDesk: a quick tour': { es: 'Tu primer día con CraftDesk: un recorrido rápido', pt: 'Seu primeiro dia no CraftDesk: um tour rápido', fr: 'Vos débuts avec CraftDesk : visite rapide', it: 'Il tuo primo giorno con CraftDesk: una guida rapida', ja: 'CraftDeskの使い方：クイックツアー' },
  'See how to add clients, manage jobs, and keep billing details organized.': { es: 'Descubre cómo añadir clientes, gestionar trabajos y organizar la facturación.', pt: 'Veja como adicionar clientes, gerenciar trabalhos e organizar as cobranças.', fr: 'Découvrez comment ajouter des clients, gérer des travaux et organiser la facturation.', it: 'Scopri come aggiungere clienti, gestire lavori e organizzare la fatturazione.', ja: '顧客の追加、仕事の管理、請求情報の整理方法をご紹介します。' },
  'Video coming soon': { es: 'Video próximamente', pt: 'Vídeo em breve', fr: 'Vidéo bientôt disponible', it: 'Video in arrivo', ja: '動画は近日公開' },
  'Common questions': { es: 'Preguntas comunes', pt: 'Perguntas comuns', fr: 'Questions courantes', it: 'Domande comuni', ja: 'よくある質問' },
  'How do I add a client?': { es: '¿Cómo añado un cliente?', pt: 'Como adiciono um cliente?', fr: 'Comment ajouter un client ?', it: 'Come aggiungo un cliente?', ja: '顧客を追加するには？' },
  'Open Clients in the sidebar and choose Add a client. Enter the client’s name and any contact details you want to keep, then save. You can also use Add a client from the dashboard.': { es: 'Abre Clientes en la barra lateral y selecciona Añadir cliente. Escribe el nombre y los datos de contacto que quieras guardar y, después, guarda. También puedes usar Añadir cliente desde el panel.', pt: 'Abra Clientes na barra lateral e escolha Adicionar cliente. Informe o nome e os dados de contato que deseja guardar e salve. Você também pode usar Adicionar cliente no painel.', fr: 'Ouvrez Clients dans la barre latérale et choisissez Ajouter un client. Saisissez son nom et les coordonnées à conserver, puis enregistrez. Vous pouvez aussi choisir Ajouter un client depuis le tableau de bord.', it: 'Apri Clienti nella barra laterale e scegli Aggiungi cliente. Inserisci il nome e i recapiti da salvare, quindi conferma. Puoi anche usare Aggiungi cliente dalla dashboard.', ja: 'サイドバーで「顧客」を開き、「顧客を追加」を選びます。名前と保存する連絡先を入力して保存してください。ダッシュボードからも追加できます。' },
  'How do I add a job for a client?': { es: '¿Cómo añado un trabajo para un cliente?', pt: 'Como adiciono um trabalho para um cliente?', fr: 'Comment ajouter un travail à un client ?', it: 'Come aggiungo un lavoro per un cliente?', ja: '顧客に仕事を追加するには？' },
  'Choose the client from the Clients list. In that client’s dashboard, use the Add a job form to enter the title, price, dates, and description. You can also start from Add a job on the dashboard and select the client there.': { es: 'Elige el cliente en la lista de Clientes. En su panel, usa el formulario Añadir un trabajo para introducir el título, el precio, las fechas y la descripción. También puedes seleccionar Añadir un trabajo en el panel principal y elegir allí al cliente.', pt: 'Escolha o cliente na lista de Clientes. No painel dele, use o formulário Adicionar trabalho para informar título, preço, datas e descrição. Você também pode selecionar Adicionar trabalho no painel principal e escolher o cliente.', fr: 'Choisissez le client dans la liste Clients. Dans son tableau de bord, utilisez le formulaire Ajouter un travail pour saisir le titre, le prix, les dates et la description. Vous pouvez aussi choisir Ajouter un travail sur le tableau de bord et sélectionner le client.', it: 'Scegli il cliente nell’elenco Clienti. Nella sua dashboard, usa il modulo Aggiungi lavoro per inserire titolo, prezzo, date e descrizione. Puoi anche scegliere Aggiungi lavoro nella dashboard e selezionare il cliente.', ja: '顧客一覧から対象を選びます。その顧客のダッシュボードで「仕事を追加」フォームにタイトル、価格、日付、説明を入力してください。メインダッシュボードから仕事を追加して顧客を選ぶこともできます。' },
  'What is the difference between billed and paid?': { es: '¿Cuál es la diferencia entre facturado y pagado?', pt: 'Qual é a diferença entre faturado e pago?', fr: 'Quelle est la différence entre facturé et payé ?', it: 'Qual è la differenza tra fatturato e pagato?', ja: '請求済みと支払い済みの違いは？' },
  'Billed means you have sent or issued the bill for the work. Paid means you have received the payment. A job can be marked as billed first, then marked paid when the money arrives.': { es: 'Facturado significa que enviaste o emitiste la factura del trabajo. Pagado significa que recibiste el dinero. Primero puedes marcar el trabajo como facturado y luego como pagado cuando llegue el pago.', pt: 'Faturado significa que você enviou ou emitiu a cobrança pelo trabalho. Pago significa que recebeu o valor. Primeiro, marque o trabalho como faturado e depois como pago quando o dinheiro chegar.', fr: 'Facturé signifie que vous avez envoyé ou émis la facture du travail. Payé signifie que vous avez reçu le paiement. Vous pouvez d’abord marquer le travail comme facturé, puis comme payé lorsque le règlement arrive.', it: 'Fatturato significa che hai inviato o emesso la fattura per il lavoro. Pagato significa che hai ricevuto il pagamento. Puoi segnare prima il lavoro come fatturato e poi come pagato quando ricevi il denaro.', ja: '「請求済み」は仕事の請求書を送付・発行した状態です。「支払い済み」は入金を受け取った状態です。まず請求済みにし、入金後に支払い済みにできます。' },
  'How can I edit client or job details?': { es: '¿Cómo edito los datos de un cliente o trabajo?', pt: 'Como edito os dados de um cliente ou trabalho?', fr: 'Comment modifier les informations d’un client ou d’un travail ?', it: 'Come modifico i dati di un cliente o di un lavoro?', ja: '顧客や仕事の詳細を編集するには？' },
  'Open the client’s dashboard. Use the pencil button beside the client name to edit contact details, or the pencil beside a job title to update that job’s information.': { es: 'Abre el panel del cliente. Usa el botón del lápiz junto al nombre para editar los datos de contacto o el lápiz junto al título del trabajo para actualizarlo.', pt: 'Abra o painel do cliente. Use o botão de lápis ao lado do nome para editar os dados de contato ou o lápis ao lado do título do trabalho para atualizá-lo.', fr: 'Ouvrez le tableau de bord du client. Utilisez le bouton en forme de crayon à côté de son nom pour modifier ses coordonnées, ou celui à côté du titre d’un travail pour le mettre à jour.', it: 'Apri la dashboard del cliente. Usa la matita accanto al nome per modificare i recapiti oppure quella accanto al titolo del lavoro per aggiornarlo.', ja: '顧客のダッシュボードを開きます。顧客名の横の鉛筆ボタンで連絡先を、仕事のタイトル横の鉛筆ボタンで仕事情報を編集できます。' },
  'How do I export a client’s information?': { es: '¿Cómo exporto la información de un cliente?', pt: 'Como exporto as informações de um cliente?', fr: 'Comment exporter les informations d’un client ?', it: 'Come esporto le informazioni di un cliente?', ja: '顧客情報をエクスポートするには？' },
  'Open that client’s dashboard and choose Export client data. CraftDesk downloads a spreadsheet with the client’s contact details and job information.': { es: 'Abre el panel del cliente y selecciona Exportar datos del cliente. CraftDesk descargará una hoja de cálculo con sus datos de contacto y la información de sus trabajos.', pt: 'Abra o painel do cliente e escolha Exportar dados do cliente. O CraftDesk baixará uma planilha com os contatos e as informações dos trabalhos.', fr: 'Ouvrez le tableau de bord du client et choisissez Exporter les données du client. CraftDesk téléchargera un tableur contenant ses coordonnées et les informations sur ses travaux.', it: 'Apri la dashboard del cliente e scegli Esporta dati cliente. CraftDesk scaricherà un foglio di calcolo con i recapiti e le informazioni sui lavori.', ja: '顧客のダッシュボードを開き、「顧客データをエクスポート」を選びます。連絡先と仕事情報を含む表計算ファイルがダウンロードされます。' },
  'Where can I change my language or theme?': { es: '¿Dónde puedo cambiar el idioma o el tema?', pt: 'Onde posso alterar o idioma ou o tema?', fr: 'Où puis-je modifier la langue ou le thème ?', it: 'Dove posso cambiare lingua o tema?', ja: '言語やテーマはどこで変更できますか？' },
  'Open Settings in the sidebar and choose Theme or Account settings. Your language and theme preferences are saved in this browser and apply across the CraftDesk pages you visit here.': { es: 'Abre Configuración en la barra lateral y elige Tema o Configuración de la cuenta. Tus preferencias de idioma y tema se guardan en este navegador y se aplican a las páginas de CraftDesk que visites aquí.', pt: 'Abra Configurações na barra lateral e escolha Tema ou Configurações da conta. Suas preferências de idioma e tema são salvas neste navegador e aplicadas às páginas do CraftDesk que você visitar aqui.', fr: 'Ouvrez Paramètres dans la barre latérale et choisissez Thème ou Paramètres du compte. Vos préférences de langue et de thème sont enregistrées dans ce navigateur et appliquées aux pages CraftDesk consultées ici.', it: 'Apri Impostazioni nella barra laterale e scegli Tema o Impostazioni account. Le preferenze di lingua e tema vengono salvate in questo browser e applicate alle pagine CraftDesk visitate qui.', ja: 'サイドバーの「設定」で「テーマ」または「アカウント設定」を選びます。言語とテーマの設定はこのブラウザーに保存され、CraftDeskの各ページに適用されます。' },
  'Your workspace': { es: 'Tu espacio de trabajo', pt: 'Seu espaço de trabalho', fr: 'Votre espace de travail', it: 'Il tuo spazio di lavoro', ja: 'ワークスペース' },
  'Clients, jobs, and follow-ups in one place': { es: 'Clientes, trabajos y seguimientos en un solo lugar', pt: 'Clientes, trabalhos e acompanhamentos em um só lugar', fr: 'Clients, travaux et suivis au même endroit', it: 'Clienti, lavori e promemoria in un unico posto', ja: '顧客、仕事、フォローアップを一か所に' },
  'A little more organized, every day.': { es: 'Un poco más de organización cada día.', pt: 'Um pouco mais de organização todos os dias.', fr: 'Un peu mieux organisé, chaque jour.', it: 'Un po’ più organizzato, ogni giorno.', ja: '毎日を少しだけ整理しましょう。' },
  'Built for independent contractors and growing crews.': { es: 'Creado para contratistas independientes y equipos en crecimiento.', pt: 'Feito para profissionais autônomos e equipes em crescimento.', fr: 'Conçu pour les entrepreneurs indépendants et les équipes en croissance.', it: 'Pensato per professionisti indipendenti e squadre in crescita.', ja: '個人事業主や成長中のチームのために。' },
  'Good work starts with good people.': { es: 'El buen trabajo comienza con buenas personas.', pt: 'Um bom trabalho começa com boas pessoas.', fr: 'Un bon travail commence avec les bonnes personnes.', it: 'Il buon lavoro inizia con le persone giuste.', ja: '良い仕事は、良い人とのつながりから。' },
  'Keep every client’s details close, so it’s easier to stay connected and keep work moving.': { es: 'Ten a mano los datos de cada cliente para mantener el contacto y avanzar con el trabajo.', pt: 'Tenha os dados de cada cliente por perto para manter o contato e dar andamento ao trabalho.', fr: 'Gardez les coordonnées de chaque client à portée de main pour rester en contact et faire avancer les travaux.', it: 'Tieni a portata di mano i dettagli dei clienti per restare in contatto e portare avanti il lavoro.', ja: '顧客情報をすぐ確認できるようにして、連絡や仕事をスムーズに進めましょう。' },
  'Add a client': { es: 'Añadir cliente', pt: 'Adicionar cliente', fr: 'Ajouter un client', it: 'Aggiungi cliente', ja: '顧客を追加' },
  'Total clients': { es: 'Total de clientes', pt: 'Total de clientes', fr: 'Nombre de clients', it: 'Totale clienti', ja: '顧客数' },
  'People in your directory': { es: 'Personas en tu directorio', pt: 'Pessoas no seu diretório', fr: 'Personnes dans votre répertoire', it: 'Persone nella tua rubrica', ja: '登録済みの顧客' },
  'Stay connected': { es: 'Mantente en contacto', pt: 'Mantenha contato', fr: 'Restez en contact', it: 'Resta in contatto', ja: 'つながりを保つ' },
  'Every detail, together': { es: 'Todos los detalles, juntos', pt: 'Todos os detalhes, juntos', fr: 'Tous les détails, réunis', it: 'Tutti i dettagli, insieme', ja: '詳細をまとめて管理' },
  'Contact information and notes in one place': { es: 'Información de contacto y notas en un solo lugar', pt: 'Informações de contato e notas em um só lugar', fr: 'Coordonnées et notes au même endroit', it: 'Contatti e note in un unico posto', ja: '連絡先とメモを一か所に' },
  'Your clients': { es: 'Tus clientes', pt: 'Seus clientes', fr: 'Vos clients', it: 'I tuoi clienti', ja: '顧客一覧' },
  'The people behind the work you do.': { es: 'Las personas detrás de tu trabajo.', pt: 'As pessoas por trás do seu trabalho.', fr: 'Les personnes derrière votre travail.', it: 'Le persone dietro al tuo lavoro.', ja: '仕事を支える人々。' },
  'Loading your clients…': { es: 'Cargando tus clientes…', pt: 'Carregando seus clientes…', fr: 'Chargement de vos clients…', it: 'Caricamento dei clienti…', ja: '顧客を読み込み中…' },
  'Your directory is ready': { es: 'Tu directorio está listo', pt: 'Seu diretório está pronto', fr: 'Votre répertoire est prêt', it: 'La tua rubrica è pronta', ja: '顧客リストの準備ができました' },
  'Add your first client to keep their details handy.': { es: 'Añade tu primer cliente para tener sus datos a mano.', pt: 'Adicione seu primeiro cliente para ter os dados sempre à mão.', fr: 'Ajoutez votre premier client pour garder ses coordonnées à portée de main.', it: 'Aggiungi il tuo primo cliente per avere i suoi dettagli a portata di mano.', ja: '最初の顧客を追加して、情報をすぐ確認できるようにしましょう。' },
  'Client directory': { es: 'Directorio de clientes', pt: 'Diretório de clientes', fr: 'Répertoire clients', it: 'Elenco clienti', ja: '顧客ディレクトリ' },
  'Quick entry': { es: 'Entrada rápida', pt: 'Cadastro rápido', fr: 'Saisie rapide', it: 'Inserimento rapido', ja: 'クイック入力' },
  'Save the details you need to stay in touch.': { es: 'Guarda los datos que necesitas para mantener el contacto.', pt: 'Salve os dados necessários para manter contato.', fr: 'Enregistrez les informations nécessaires pour rester en contact.', it: 'Salva i dettagli che ti servono per restare in contatto.', ja: '連絡に必要な情報を保存しましょう。' },
  'Client name': { es: 'Nombre del cliente', pt: 'Nome do cliente', fr: 'Nom du client', it: 'Nome cliente', ja: '顧客名' },
  'Email': { es: 'Correo electrónico', pt: 'E-mail', fr: 'E-mail', it: 'E-mail', ja: 'メールアドレス' },
  'Phone': { es: 'Teléfono', pt: 'Telefone', fr: 'Téléphone', it: 'Telefono', ja: '電話番号' },
  'Address': { es: 'Dirección', pt: 'Endereço', fr: 'Adresse', it: 'Indirizzo', ja: '住所' },
  'Notes': { es: 'Notas', pt: 'Observações', fr: 'Notes', it: 'Note', ja: 'メモ' },
  'Name': { es: 'Nombre', pt: 'Nome', fr: 'Nom', it: 'Nome', ja: '名前' },
  'Email address': { es: 'Dirección de correo', pt: 'Endereço de e-mail', fr: 'Adresse e-mail', it: 'Indirizzo e-mail', ja: 'メールアドレス' },
  'Phone number': { es: 'Número de teléfono', pt: 'Número de telefone', fr: 'Numéro de téléphone', it: 'Numero di telefono', ja: '電話番号' },
  'Account type': { es: 'Tipo de cuenta', pt: 'Tipo de conta', fr: 'Type de compte', it: 'Tipo di account', ja: 'アカウントの種類' },
  'Contractor': { es: 'Contratista', pt: 'Prestador de serviços', fr: 'Entrepreneur', it: 'Appaltatore', ja: '請負業者' },
  'Update profile': { es: 'Actualizar perfil', pt: 'Atualizar perfil', fr: 'Mettre à jour le profil', it: 'Aggiorna profilo', ja: 'プロフィールを更新' },
  'Confirm changes': { es: 'Confirmar cambios', pt: 'Confirmar alterações', fr: 'Confirmer les modifications', it: 'Conferma modifiche', ja: '変更を確定' },
  'Cancel': { es: 'Cancelar', pt: 'Cancelar', fr: 'Annuler', it: 'Annulla', ja: 'キャンセル' },
  'Not provided': { es: 'No indicado', pt: 'Não informado', fr: 'Non renseigné', it: 'Non specificato', ja: '未入力' },
  'Manage your notifications, security, and account preferences.': { es: 'Administra tus notificaciones, seguridad y preferencias de cuenta.', pt: 'Gerencie suas notificações, segurança e preferências da conta.', fr: 'Gérez vos notifications, votre sécurité et vos préférences de compte.', it: 'Gestisci notifiche, sicurezza e preferenze dell’account.', ja: '通知、セキュリティ、アカウント設定を管理します。' },
  'Notification preferences are saved in this browser. Email delivery requires a configured CraftDesk email service. Theme, language, and privacy preferences are saved in this browser.': { es: 'Las preferencias de notificación se guardan en este navegador. El envío de correos requiere un servicio de CraftDesk configurado. Las preferencias de tema, idioma y privacidad también se guardan aquí.', pt: 'As preferências de notificação são salvas neste navegador. O envio de e-mails exige um serviço CraftDesk configurado. As preferências de tema, idioma e privacidade também são salvas aqui.', fr: 'Les préférences de notification sont enregistrées dans ce navigateur. L’envoi d’e-mails nécessite un service CraftDesk configuré. Les préférences de thème, de langue et de confidentialité sont également enregistrées ici.', it: 'Le preferenze di notifica vengono salvate in questo browser. L’invio di e-mail richiede un servizio CraftDesk configurato. Anche le preferenze di tema, lingua e privacy vengono salvate qui.', ja: '通知設定はこのブラウザーに保存されます。メール送信にはCraftDeskのメールサービス設定が必要です。テーマ、言語、プライバシー設定もここに保存されます。' },
  'Security': { es: 'Seguridad', pt: 'Segurança', fr: 'Sécurité', it: 'Sicurezza', ja: 'セキュリティ' },
  'Privacy': { es: 'Privacidad', pt: 'Privacidade', fr: 'Confidentialité', it: 'Privacy', ja: 'プライバシー' },
  'Account preferences': { es: 'Preferencias de cuenta', pt: 'Preferências da conta', fr: 'Préférences du compte', it: 'Preferenze account', ja: 'アカウント設定' },
  'Notifications': { es: 'Notificaciones', pt: 'Notificações', fr: 'Notifications', it: 'Notifiche', ja: '通知' },
  'Choose which CraftDesk email updates you want to receive. Categories start enabled, and you can turn off any category.': { es: 'Elige qué novedades de CraftDesk quieres recibir por correo. Las categorías empiezan activadas y puedes desactivar cualquiera.', pt: 'Escolha quais atualizações do CraftDesk deseja receber por e-mail. As categorias começam ativadas e você pode desativar qualquer uma.', fr: 'Choisissez les actualités CraftDesk à recevoir par e-mail. Les catégories sont activées par défaut et vous pouvez en désactiver.', it: 'Scegli quali aggiornamenti CraftDesk ricevere via e-mail. Le categorie sono attive per impostazione iniziale e puoi disattivarle.', ja: 'CraftDeskから受け取るメール更新を選択します。カテゴリは初期状態で有効ですが、個別に無効にできます。' },
  'Email notifications': { es: 'Notificaciones por correo', pt: 'Notificações por e-mail', fr: 'Notifications par e-mail', it: 'Notifiche e-mail', ja: 'メール通知' },
  'Workspace notifications': { es: 'Notificaciones del espacio de trabajo', pt: 'Notificações do espaço de trabalho', fr: 'Notifications de l’espace de travail', it: 'Notifiche dello spazio di lavoro', ja: 'ワークスペース通知' },
  'Pause or resume optional notifications below.': { es: 'Pausa o reanuda las notificaciones opcionales a continuación.', pt: 'Pause ou retome as notificações opcionais abaixo.', fr: 'Mettez en pause ou reprenez les notifications facultatives ci-dessous.', it: 'Sospendi o riattiva le notifiche facoltative qui sotto.', ja: '以下で任意の通知を一時停止または再開できます。' },
  'Language': { es: 'Idioma', pt: 'Idioma', fr: 'Langue', it: 'Lingua', ja: '言語' },
  'Choose how CraftDesk presents account and workspace settings.': { es: 'Elige cómo CraftDesk muestra la configuración de la cuenta y del espacio de trabajo.', pt: 'Escolha como o CraftDesk apresenta as configurações da conta e do espaço de trabalho.', fr: 'Choisissez comment CraftDesk présente les paramètres du compte et de l’espace de travail.', it: 'Scegli come CraftDesk mostra le impostazioni dell’account e dello spazio di lavoro.', ja: 'CraftDeskでのアカウントとワークスペース設定の表示方法を選択します。' },
  'Choose your preferred language for account settings.': { es: 'Elige el idioma que prefieres para la configuración de la cuenta.', pt: 'Escolha o idioma preferido para as configurações da conta.', fr: 'Choisissez votre langue préférée pour les paramètres du compte.', it: 'Scegli la lingua preferita per le impostazioni dell’account.', ja: 'アカウント設定で使用する言語を選択します。' },
  'Your language preference is saved in this browser.': { es: 'Tu preferencia de idioma se guarda en este navegador.', pt: 'Sua preferência de idioma é salva neste navegador.', fr: 'Votre préférence linguistique est enregistrée dans ce navigateur.', it: 'La preferenza della lingua viene salvata in questo browser.', ja: '言語設定はこのブラウザーに保存されます。' },
  'Delete your account': { es: 'Eliminar tu cuenta', pt: 'Excluir sua conta', fr: 'Supprimer votre compte', it: 'Elimina il tuo account', ja: 'アカウントを削除' },
  'Account removal is handled by your CraftDesk project administrator. Contact them to discuss account closure and your stored workspace information.': { es: 'El administrador de tu proyecto CraftDesk gestiona la eliminación de cuentas. Ponte en contacto con él para hablar del cierre y de la información guardada.', pt: 'O administrador do seu projeto CraftDesk gerencia a exclusão da conta. Fale com ele sobre o encerramento e as informações armazenadas.', fr: 'La suppression du compte est gérée par l’administrateur de votre projet CraftDesk. Contactez-le pour discuter de la fermeture et des informations enregistrées.', it: 'La rimozione dell’account è gestita dall’amministratore del progetto CraftDesk. Contattalo per discutere la chiusura e i dati salvati.', ja: 'アカウントの削除はCraftDeskプロジェクト管理者が対応します。削除や保存済み情報について管理者にお問い合わせください。' },
  'For client privacy, deleting your account permanently removes your workspace data—including client and job records—from our servers. Export a copy before requesting account removal; deleted data can’t be recovered.': { es: 'Para proteger la privacidad de tus clientes, al eliminar tu cuenta se borrarán permanentemente de nuestros servidores los datos del espacio de trabajo, incluidos los clientes y trabajos. Exporta una copia antes de solicitar la eliminación; los datos borrados no se pueden recuperar.', pt: 'Para proteger a privacidade dos clientes, excluir sua conta removerá permanentemente dos nossos servidores os dados do espaço de trabalho, incluindo clientes e trabalhos. Exporte uma cópia antes de solicitar a exclusão; os dados removidos não podem ser recuperados.', fr: 'Pour protéger la confidentialité des clients, la suppression de votre compte effacera définitivement de nos serveurs les données de votre espace de travail, y compris les clients et les travaux. Exportez une copie avant de demander la suppression ; les données effacées ne peuvent pas être récupérées.', it: 'Per tutelare la privacy dei clienti, eliminando l’account verranno rimossi definitivamente dai nostri server i dati dello spazio di lavoro, inclusi clienti e lavori. Esporta una copia prima di richiedere la rimozione; i dati eliminati non possono essere recuperati.', ja: 'お客様のプライバシー保護のため、アカウントを削除すると、クライアントや仕事の記録を含むワークスペースデータがサーバーから完全に削除されます。削除を申請する前にデータをエクスポートしてください。削除したデータは復元できません。' },
  'Export all data': { es: 'Exportar todos los datos', pt: 'Exportar todos os dados', fr: 'Exporter toutes les données', it: 'Esporta tutti i dati', ja: 'すべてのデータをエクスポート' },
  'Exporting…': { es: 'Exportando…', pt: 'Exportando…', fr: 'Exportation…', it: 'Esportazione…', ja: 'エクスポート中…' },
  'Your workspace data has been exported.': { es: 'Se exportaron los datos de tu espacio de trabajo.', pt: 'Os dados do seu espaço de trabalho foram exportados.', fr: 'Les données de votre espace de travail ont été exportées.', it: 'I dati dello spazio di lavoro sono stati esportati.', ja: 'ワークスペースデータをエクスポートしました。' },
  'We couldn’t export your workspace data. Please try again.': { es: 'No se pudieron exportar los datos del espacio de trabajo. Inténtalo de nuevo.', pt: 'Não foi possível exportar os dados do espaço de trabalho. Tente novamente.', fr: 'Impossible d’exporter les données de votre espace de travail. Veuillez réessayer.', it: 'Impossibile esportare i dati dello spazio di lavoro. Riprova.', ja: 'ワークスペースデータをエクスポートできませんでした。もう一度お試しください。' },
  'Delete account': { es: 'Eliminar cuenta', pt: 'Excluir conta', fr: 'Supprimer le compte', it: 'Elimina account', ja: 'アカウントを削除' },
  'Your profile': { es: 'Tu perfil', pt: 'Seu perfil', fr: 'Votre profil', it: 'Il tuo profilo', ja: 'プロフィール' },
  'View the account details you use to sign in to CraftDesk.': { es: 'Consulta los datos de cuenta que usas para iniciar sesión en CraftDesk.', pt: 'Veja os dados da conta que você usa para entrar no CraftDesk.', fr: 'Consultez les informations utilisées pour vous connecter à CraftDesk.', it: 'Visualizza i dati che usi per accedere a CraftDesk.', ja: 'CraftDeskへのサインインに使用するアカウント情報を確認します。' },
  'Recent jobs': { es: 'Trabajos recientes', pt: 'Trabalhos recentes', fr: 'Travaux récents', it: 'Lavori recenti', ja: '最近の仕事' },
  'A quick look at what’s on your plate.': { es: 'Un vistazo rápido a tus tareas pendientes.', pt: 'Uma visão rápida do que está por vir.', fr: 'Un aperçu rapide de ce qui vous attend.', it: 'Uno sguardo rapido alle attività in corso.', ja: '進行中の仕事を簡単に確認できます。' },
  'Jobs in progress': { es: 'Trabajos en curso', pt: 'Trabalhos em andamento', fr: 'Travaux en cours', it: 'Lavori in corso', ja: '進行中の仕事' },
  'Paid revenue': { es: 'Ingresos cobrados', pt: 'Receita recebida', fr: 'Revenus encaissés', it: 'Ricavi incassati', ja: '入金済みの売上' },
  'From completed, paid work': { es: 'De trabajos completados y pagados', pt: 'De trabalhos concluídos e pagos', fr: 'Pour les travaux terminés et payés', it: 'Da lavori completati e pagati', ja: '完了・支払い済みの仕事' },
  'No jobs recorded yet': { es: 'Aún no hay trabajos registrados', pt: 'Ainda não há trabalhos registrados', fr: 'Aucun travail enregistré', it: 'Nessun lavoro registrato', ja: '仕事はまだ登録されていません' },
  'Add your first job to start tracking progress.': { es: 'Añade tu primer trabajo para comenzar a seguir el progreso.', pt: 'Adicione seu primeiro trabalho para acompanhar o progresso.', fr: 'Ajoutez votre premier travail pour suivre sa progression.', it: 'Aggiungi il primo lavoro per iniziare a seguirne i progressi.', ja: '最初の仕事を追加して進捗を記録しましょう。' },
  'Add a job': { es: 'Añadir trabajo', pt: 'Adicionar trabalho', fr: 'Ajouter un travail', it: 'Aggiungi lavoro', ja: '仕事を追加' },
  'Keep the next piece of work moving.': { es: 'Mantén en marcha el próximo trabajo.', pt: 'Mantenha o próximo trabalho em andamento.', fr: 'Faites avancer le prochain travail.', it: 'Fai avanzare il prossimo lavoro.', ja: '次の仕事を進めましょう。' },
  'Job title': { es: 'Título del trabajo', pt: 'Título do trabalho', fr: 'Titre du travail', it: 'Titolo del lavoro', ja: '仕事のタイトル' },
  'Description': { es: 'Descripción', pt: 'Descrição', fr: 'Description', it: 'Descrizione', ja: '説明' },
  'Mark as paid': { es: 'Marcar como pagado', pt: 'Marcar como pago', fr: 'Marquer comme payé', it: 'Segna come pagato', ja: '支払い済みにする' },
  'Paid': { es: 'Pagado', pt: 'Pago', fr: 'Payé', it: 'Pagato', ja: '支払い済み' },
  'In progress': { es: 'En curso', pt: 'Em andamento', fr: 'En cours', it: 'In corso', ja: '進行中' },
  'Completed': { es: 'Completado', pt: 'Concluído', fr: 'Terminé', it: 'Completato', ja: '完了' },
  'Sign in': { es: 'Iniciar sesión', pt: 'Entrar', fr: 'Se connecter', it: 'Accedi', ja: 'ログイン' },
  'Sign in to CraftDesk': { es: 'Iniciar sesión en CraftDesk', pt: 'Entrar no CraftDesk', fr: 'Se connecter à CraftDesk', it: 'Accedi a CraftDesk', ja: 'CraftDeskにログイン' },
  'Get started': { es: 'Comenzar', pt: 'Começar', fr: 'Commencer', it: 'Inizia', ja: '始める' },
  'Create your workspace': { es: 'Crea tu espacio de trabajo', pt: 'Crie seu espaço de trabalho', fr: 'Créez votre espace de travail', it: 'Crea il tuo spazio di lavoro', ja: 'ワークスペースを作成' },
  'Welcome back': { es: 'Qué bueno verte', pt: 'Boas-vindas de volta', fr: 'Content de vous revoir', it: 'Bentornato', ja: 'おかえりなさい' },
  'Pick up right where your work left off.': { es: 'Continúa justo donde dejaste tu trabajo.', pt: 'Continue exatamente de onde parou.', fr: 'Reprenez là où vous en étiez.', it: 'Riprendi da dove avevi lasciato.', ja: '前回の続きから始めましょう。' },
  'Password': { es: 'Contraseña', pt: 'Senha', fr: 'Mot de passe', it: 'Password', ja: 'パスワード' },
  'Forgot password?': { es: '¿Olvidaste tu contraseña?', pt: 'Esqueceu a senha?', fr: 'Mot de passe oublié ?', it: 'Password dimenticata?', ja: 'パスワードをお忘れですか？' },
  'New to CraftDesk?': { es: '¿Nuevo en CraftDesk?', pt: 'Novo no CraftDesk?', fr: 'Nouveau sur CraftDesk ?', it: 'È la prima volta su CraftDesk?', ja: 'CraftDeskを初めて利用しますか？' },
  'Create an account': { es: 'Crear una cuenta', pt: 'Criar uma conta', fr: 'Créer un compte', it: 'Crea un account', ja: 'アカウントを作成' },
  'Good work deserves a little less paperwork.': { es: 'El buen trabajo merece menos papeleo.', pt: 'Um bom trabalho merece menos burocracia.', fr: 'Le bon travail mérite moins de paperasse.', it: 'Il buon lavoro merita meno scartoffie.', ja: '良い仕事に、面倒な書類作業を少しでも減らそう。' },
  'CraftDesk keeps your clients, jobs, and payments together, so you can spend less time tracking details and more time doing the work.': { es: 'CraftDesk reúne clientes, trabajos y pagos para que dediques menos tiempo a controlar detalles y más a trabajar.', pt: 'O CraftDesk reúne clientes, trabalhos e pagamentos para você gastar menos tempo controlando detalhes e mais tempo trabalhando.', fr: 'CraftDesk regroupe vos clients, travaux et paiements pour passer moins de temps à suivre les détails et plus à travailler.', it: 'CraftDesk riunisce clienti, lavori e pagamenti, così dedichi meno tempo ai dettagli e più al lavoro.', ja: 'CraftDeskで顧客、仕事、支払いをまとめて管理。細かな確認に費やす時間を減らし、仕事に集中できます。' },
  'Know your clients': { es: 'Conoce a tus clientes', pt: 'Conheça seus clientes', fr: 'Connaissez vos clients', it: 'Conosci i tuoi clienti', ja: '顧客を把握する' },
  'Keep jobs moving': { es: 'Mantén los trabajos en marcha', pt: 'Mantenha os trabalhos em andamento', fr: 'Faites avancer les travaux', it: 'Fai avanzare i lavori', ja: '仕事をスムーズに進める' },
  'Stay on top of payment': { es: 'Controla los pagos', pt: 'Acompanhe os pagamentos', fr: 'Suivez les paiements', it: 'Tieni sotto controllo i pagamenti', ja: '支払い状況を把握する' },
  'Make it yours': { es: 'Hazlo a tu manera', pt: 'Personalize do seu jeito', fr: 'Personnalisez votre espace', it: 'Personalizzalo', ja: '自分らしく設定' },
  'Choose the look that feels right for your workspace.': { es: 'Elige el aspecto que mejor se adapte a tu espacio de trabajo.', pt: 'Escolha a aparência ideal para seu espaço de trabalho.', fr: 'Choisissez l’apparence qui convient à votre espace de travail.', it: 'Scegli l’aspetto più adatto al tuo spazio di lavoro.', ja: 'ワークスペースに合った表示テーマを選択します。' },
  'Your theme choice is saved in this browser and applied across the dashboard.': { es: 'Tu tema se guarda en este navegador y se aplica en todo el panel.', pt: 'Seu tema é salvo neste navegador e aplicado em todo o painel.', fr: 'Votre thème est enregistré dans ce navigateur et appliqué à tout le tableau de bord.', it: 'Il tema viene salvato in questo browser e applicato all’intero dashboard.', ja: 'テーマはこのブラウザーに保存され、ダッシュボード全体に適用されます。' },
  'Business overview': { es: 'Resumen del negocio', pt: 'Visão geral do negócio', fr: 'Vue d’ensemble de l’activité', it: 'Panoramica aziendale', ja: 'ビジネス概要' },
  'Good work starts here.': { es: 'El buen trabajo empieza aquí.', pt: 'Um bom trabalho começa aqui.', fr: 'Le bon travail commence ici.', it: 'Il buon lavoro inizia qui.', ja: '良い仕事はここから。' },
  'Keep an eye on the jobs in motion and the people who make your business run.': { es: 'Sigue de cerca los trabajos en curso y a las personas que hacen funcionar tu negocio.', pt: 'Acompanhe os trabalhos em andamento e as pessoas que fazem seu negócio funcionar.', fr: 'Suivez les travaux en cours et les personnes qui font avancer votre activité.', it: 'Tieni d’occhio i lavori in corso e le persone che mandano avanti la tua attività.', ja: '進行中の仕事と、ビジネスを支える人々を確認しましょう。' },
  'Ready for your next follow-up': { es: 'Listo para tu próximo seguimiento', pt: 'Pronto para seu próximo acompanhamento', fr: 'Prêt pour votre prochain suivi', it: 'Pronto per il prossimo promemoria', ja: '次のフォローアップを確認' },
  'Recent work': { es: 'Trabajos recientes', pt: 'Trabalhos recentes', fr: 'Travaux récents', it: 'Lavori recenti', ja: '最近の仕事' },
  'A quick snapshot': { es: 'Un resumen rápido', pt: 'Um resumo rápido', fr: 'Un aperçu rapide', it: 'Una rapida panoramica', ja: '簡単な概要' },
  'Select a client': { es: 'Selecciona un cliente', pt: 'Selecione um cliente', fr: 'Sélectionnez un client', it: 'Seleziona un cliente', ja: '顧客を選択' },
  'Create job': { es: 'Crear trabajo', pt: 'Criar trabalho', fr: 'Créer un travail', it: 'Crea lavoro', ja: '仕事を作成' },
  'Confirm payment status': { es: 'Confirmar estado del pago', pt: 'Confirmar status do pagamento', fr: 'Confirmer le statut du paiement', it: 'Conferma stato del pagamento', ja: '支払い状況を確認' },
  'This item seems not to be paid, a bill needs to be processed, are you sure you want to continue?': { es: 'Este artículo parece no estar pagado; hay que procesar una factura. ¿Seguro que quieres continuar?', pt: 'Este item parece não estar pago; uma fatura precisa ser processada. Tem certeza de que deseja continuar?', fr: 'Cet élément semble impayé ; une facture doit être traitée. Voulez-vous vraiment continuer ?', it: 'Questo elemento sembra non pagato; è necessario elaborare una fattura. Vuoi continuare?', ja: 'この項目は未払いのようです。請求書の処理が必要です。続行しますか？' },
  'Are you sure you want to make these changes?': { es: '¿Seguro que quieres aplicar estos cambios?', pt: 'Tem certeza de que deseja fazer estas alterações?', fr: 'Voulez-vous vraiment apporter ces modifications ?', it: 'Vuoi davvero applicare queste modifiche?', ja: 'これらの変更を適用してもよろしいですか？' },
  'Confirm profile changes': { es: 'Confirmar cambios del perfil', pt: 'Confirmar alterações do perfil', fr: 'Confirmer les modifications du profil', it: 'Conferma modifiche al profilo', ja: 'プロフィールの変更を確定' },
  'Two-factor authentication': { es: 'Autenticación de dos factores', pt: 'Autenticação de dois fatores', fr: 'Authentification à deux facteurs', it: 'Autenticazione a due fattori', ja: '2要素認証' },
  'Manage how you sign in and protect your CraftDesk account.': { es: 'Administra cómo inicias sesión y proteges tu cuenta de CraftDesk.', pt: 'Gerencie como você entra e protege sua conta CraftDesk.', fr: 'Gérez votre connexion et protégez votre compte CraftDesk.', it: 'Gestisci l’accesso e proteggi il tuo account CraftDesk.', ja: 'CraftDeskへのサインイン方法とアカウント保護を管理します。' },
  'Change password': { es: 'Cambiar contraseña', pt: 'Alterar senha', fr: 'Changer le mot de passe', it: 'Cambia password', ja: 'パスワードを変更' },
  'Update the password you use to sign in to CraftDesk.': { es: 'Actualiza la contraseña que usas para iniciar sesión en CraftDesk.', pt: 'Atualize a senha usada para entrar no CraftDesk.', fr: 'Mettez à jour le mot de passe utilisé pour vous connecter à CraftDesk.', it: 'Aggiorna la password usata per accedere a CraftDesk.', ja: 'CraftDeskへのサインインに使用するパスワードを更新します。' },
  'Add a time-based authenticator code for extra protection at sign-in.': { es: 'Añade un código de autenticación temporal para proteger mejor el inicio de sesión.', pt: 'Adicione um código de autenticação temporário para proteger ainda mais o acesso.', fr: 'Ajoutez un code d’authentification temporaire pour mieux protéger la connexion.', it: 'Aggiungi un codice di autenticazione temporaneo per proteggere l’accesso.', ja: '時間ベースの認証コードを追加して、サインインを保護します。' },
  'Before you begin': { es: 'Antes de comenzar', pt: 'Antes de começar', fr: 'Avant de commencer', it: 'Prima di iniziare', ja: '始める前に' },
  'Authenticator code': { es: 'Código de autenticación', pt: 'Código do autenticador', fr: 'Code d’authentification', it: 'Codice di autenticazione', ja: '認証コード' },
  'Cancel setup': { es: 'Cancelar configuración', pt: 'Cancelar configuração', fr: 'Annuler la configuration', it: 'Annulla configurazione', ja: '設定をキャンセル' },
  'Verify and enable': { es: 'Verificar y activar', pt: 'Verificar e ativar', fr: 'Vérifier et activer', it: 'Verifica e attiva', ja: '確認して有効化' },
  'Privacy statement': { es: 'Declaración de privacidad', pt: 'Declaração de privacidade', fr: 'Déclaration de confidentialité', it: 'Informativa sulla privacy', ja: 'プライバシーに関する声明' },
  'Required browser storage': { es: 'Almacenamiento obligatorio del navegador', pt: 'Armazenamento obrigatório do navegador', fr: 'Stockage obligatoire du navigateur', it: 'Archiviazione necessaria del browser', ja: '必須のブラウザー保存領域' },
  'Required': { es: 'Obligatorio', pt: 'Obrigatório', fr: 'Obligatoire', it: 'Obbligatorio', ja: '必須' },
  'Optional preferences': { es: 'Preferencias opcionales', pt: 'Preferências opcionais', fr: 'Préférences facultatives', it: 'Preferenze facoltative', ja: '任意の設定' },
  'Allow CraftDesk to remember optional browser preferences, including language and notification choices.': { es: 'Permite que CraftDesk recuerde las preferencias opcionales del navegador, como el idioma y las notificaciones.', pt: 'Permita que o CraftDesk salve preferências opcionais do navegador, como idioma e notificações.', fr: 'Autorisez CraftDesk à mémoriser les préférences facultatives du navigateur, comme la langue et les notifications.', it: 'Consenti a CraftDesk di ricordare le preferenze facoltative del browser, come lingua e notifiche.', ja: '言語や通知など、任意のブラウザー設定をCraftDeskに保存します。' },
  'Choose which workspace reminders you want CraftDesk to show you.': { es: 'Elige qué recordatorios del espacio de trabajo quieres ver en CraftDesk.', pt: 'Escolha quais lembretes do espaço de trabalho deseja ver no CraftDesk.', fr: 'Choisissez les rappels CraftDesk à afficher dans votre espace de travail.', it: 'Scegli quali promemoria di CraftDesk visualizzare nello spazio di lavoro.', ja: 'CraftDeskに表示するワークスペースのリマインダーを選択します。' },
  'Active jobs': { es: 'Trabajos activos', pt: 'Trabalhos ativos', fr: 'Travaux actifs', it: 'Lavori attivi', ja: '進行中の仕事' },
  'A good week of work': { es: 'Una buena semana de trabajo', pt: 'Uma boa semana de trabalho', fr: 'Une belle semaine de travail', it: 'Una buona settimana di lavoro', ja: '充実した一週間' },
  'To follow up': { es: 'Seguimientos pendientes', pt: 'Acompanhar', fr: 'À suivre', it: 'Da ricontattare', ja: '要フォローアップ' },
  'Keep payments in view': { es: 'Controla los pagos', pt: 'Acompanhe os pagamentos', fr: 'Gardez un œil sur les paiements', it: 'Tieni d’occhio i pagamenti', ja: '支払いを確認' },
  'Everything in its place': { es: 'Todo en su sitio', pt: 'Tudo em seu lugar', fr: 'Chaque chose à sa place', it: 'Tutto al suo posto', ja: '必要な情報を一か所に' },
  'This week': { es: 'Esta semana', pt: 'Esta semana', fr: 'Cette semaine', it: 'Questa settimana', ja: '今週' },
  'A calmer way to run the day': { es: 'Una forma más tranquila de organizar tu día', pt: 'Uma forma mais tranquila de organizar seu dia', fr: 'Une journée mieux organisée, en toute sérénité', it: 'Un modo più sereno di organizzare la giornata', ja: '毎日をもっと落ち着いて進めるために' },
  'I already have an account': { es: 'Ya tengo una cuenta', pt: 'Já tenho uma conta', fr: 'J’ai déjà un compte', it: 'Ho già un account', ja: 'すでにアカウントをお持ちの方' },
  'A straightforward home for the people and projects behind your business.': { es: 'Un espacio sencillo para las personas y los proyectos de tu negocio.', pt: 'Um lugar simples para as pessoas e os projetos do seu negócio.', fr: 'Un espace simple pour les personnes et les projets de votre activité.', it: 'Un posto semplice per le persone e i progetti della tua attività.', ja: 'ビジネスを支える人々やプロジェクトをシンプルに管理。' },
  'Made for the workday': { es: 'Hecho para tu jornada laboral', pt: 'Feito para o dia de trabalho', fr: 'Pensé pour votre journée de travail', it: 'Pensato per la giornata lavorativa', ja: '日々の仕事のために' },
  'The details that keep a business moving.': { es: 'Los detalles que mantienen un negocio en marcha.', pt: 'Os detalhes que mantêm um negócio em movimento.', fr: 'Les détails qui font avancer une activité.', it: 'I dettagli che fanno andare avanti un’attività.', ja: 'ビジネスを前に進める細かな情報。' },
  'Keep contact details and the notes you need close at hand.': { es: 'Ten a mano los datos de contacto y las notas que necesitas.', pt: 'Tenha por perto os contatos e as anotações necessárias.', fr: 'Gardez les coordonnées et les notes utiles à portée de main.', it: 'Tieni a portata di mano contatti e note utili.', ja: '連絡先や必要なメモをすぐ確認できます。' },
  'See what is underway, what is finished, and what needs attention.': { es: 'Consulta lo que está en curso, lo que terminó y lo que requiere atención.', pt: 'Veja o que está em andamento, o que foi concluído e o que precisa de atenção.', fr: 'Consultez les travaux en cours, terminés et ceux qui nécessitent votre attention.', it: 'Scopri cosa è in corso, cosa è terminato e cosa richiede attenzione.', ja: '進行中、完了、対応が必要な仕事を確認できます。' },
  'Track job amounts and see which work has been paid for.': { es: 'Controla los importes de los trabajos y consulta cuáles se han pagado.', pt: 'Acompanhe os valores dos trabalhos e veja quais foram pagos.', fr: 'Suivez les montants des travaux et ceux qui ont été payés.', it: 'Monitora gli importi dei lavori e verifica quali sono stati pagati.', ja: '仕事の金額と支払い状況を確認できます。' },
  'Check your email to confirm': { es: 'Revisa tu correo para confirmar', pt: 'Confira seu e-mail para confirmar', fr: 'Consultez votre e-mail pour confirmer', it: 'Controlla l’e-mail per confermare', ja: 'メールを確認して認証してください' },
  'Thank you for signing up!': { es: '¡Gracias por registrarte!', pt: 'Obrigado por se cadastrar!', fr: 'Merci de vous être inscrit !', it: 'Grazie per esserti registrato!', ja: 'ご登録ありがとうございます！' },
  'Verify it’s you': { es: 'Confirma que eres tú', pt: 'Confirme que é você', fr: 'Confirmez votre identité', it: 'Verifica che sei tu', ja: '本人確認' },
  'Return to sign in': { es: 'Volver al inicio de sesión', pt: 'Voltar para entrar', fr: 'Retour à la connexion', it: 'Torna all’accesso', ja: 'ログインに戻る' },
  'Manage your CraftDesk workspace': { es: 'Administra tu espacio de trabajo de CraftDesk', pt: 'Gerencie seu espaço de trabalho CraftDesk', fr: 'Gérez votre espace de travail CraftDesk', it: 'Gestisci il tuo spazio di lavoro CraftDesk', ja: 'CraftDeskワークスペースを管理' },
  'Clients and workspace': { es: 'Clientes y espacio de trabajo', pt: 'Clientes e espaço de trabalho', fr: 'Clients et espace de travail', it: 'Clienti e spazio di lavoro', ja: '顧客とワークスペース' },
  'Client directory and workspace updates.': { es: 'Novedades del directorio de clientes y del espacio de trabajo.', pt: 'Atualizações do diretório de clientes e do espaço de trabalho.', fr: 'Actualités du répertoire clients et de l’espace de travail.', it: 'Aggiornamenti sull’elenco clienti e sullo spazio di lavoro.', ja: '顧客一覧とワークスペースの更新情報。' },
  'Account and security': { es: 'Cuenta y seguridad', pt: 'Conta e segurança', fr: 'Compte et sécurité', it: 'Account e sicurezza', ja: 'アカウントとセキュリティ' },
  'Sign-in, password, and account security updates.': { es: 'Novedades sobre inicio de sesión, contraseña y seguridad de la cuenta.', pt: 'Atualizações sobre acesso, senha e segurança da conta.', fr: 'Actualités sur la connexion, le mot de passe et la sécurité du compte.', it: 'Aggiornamenti su accesso, password e sicurezza dell’account.', ja: 'サインイン、パスワード、アカウントのセキュリティ情報。' },
  'Jobs and payments': { es: 'Trabajos y pagos', pt: 'Trabalhos e pagamentos', fr: 'Travaux et paiements', it: 'Lavori e pagamenti', ja: '仕事と支払い' },
  'Job status, due dates, and payment updates.': { es: 'Novedades sobre el estado de trabajos, fechas límite y pagos.', pt: 'Atualizações sobre status dos trabalhos, prazos e pagamentos.', fr: 'Actualités sur l’état des travaux, les échéances et les paiements.', it: 'Aggiornamenti su stato dei lavori, scadenze e pagamenti.', ja: '仕事の状況、期限、支払いに関する更新情報。' },
  'CraftDesk news': { es: 'Novedades de CraftDesk', pt: 'Novidades do CraftDesk', fr: 'Actualités CraftDesk', it: 'Novità CraftDesk', ja: 'CraftDeskのお知らせ' },
  'Optional product tips and feature announcements.': { es: 'Consejos de producto y novedades opcionales sobre funciones.', pt: 'Dicas do produto e anúncios opcionais de recursos.', fr: 'Conseils facultatifs et annonces de nouvelles fonctionnalités.', it: 'Suggerimenti facoltativi e annunci sulle funzionalità.', ja: '製品のヒントや新機能のお知らせ。' },
  'Client': { es: 'Cliente', pt: 'Cliente', fr: 'Client', it: 'Cliente', ja: '顧客' },
  'Add client': { es: 'Añadir cliente', pt: 'Adicionar cliente', fr: 'Ajouter un client', it: 'Aggiungi cliente', ja: '顧客を追加' },
  'No contact details yet': { es: 'Aún no hay datos de contacto', pt: 'Ainda não há dados de contato', fr: 'Aucune coordonnée pour le moment', it: 'Nessun dato di contatto', ja: '連絡先情報はまだありません' },
  '(optional)': { es: '(opcional)', pt: '(opcional)', fr: '(facultatif)', it: '(facoltativo)', ja: '(任意)' },
  'Already have an account?': { es: '¿Ya tienes una cuenta?', pt: 'Já tem uma conta?', fr: 'Vous avez déjà un compte ?', it: 'Hai già un account?', ja: 'すでにアカウントをお持ちですか？' },
  'Create your account': { es: 'Crea tu cuenta', pt: 'Crie sua conta', fr: 'Créez votre compte', it: 'Crea il tuo account', ja: 'アカウントを作成' },
  'A smoother workday starts with one clear place for your clients and jobs.': { es: 'Una jornada más sencilla empieza con un solo lugar para tus clientes y trabajos.', pt: 'Um dia de trabalho mais tranquilo começa com um só lugar para clientes e trabalhos.', fr: 'Une journée plus simple commence par un espace unique pour vos clients et vos travaux.', it: 'Una giornata più semplice inizia con un unico spazio per clienti e lavori.', ja: '顧客と仕事を一か所にまとめて、スムーズな一日を始めましょう。' },
  'Confirm password': { es: 'Confirmar contraseña', pt: 'Confirmar senha', fr: 'Confirmer le mot de passe', it: 'Conferma password', ja: 'パスワードを確認' },
  'Create account': { es: 'Crear cuenta', pt: 'Criar conta', fr: 'Créer un compte', it: 'Crea account', ja: 'アカウントを作成' },
  'Saving...': { es: 'Guardando…', pt: 'Salvando…', fr: 'Enregistrement…', it: 'Salvataggio…', ja: '保存中…' },
  'Save new password': { es: 'Guardar nueva contraseña', pt: 'Salvar nova senha', fr: 'Enregistrer le nouveau mot de passe', it: 'Salva nuova password', ja: '新しいパスワードを保存' },
  'New password': { es: 'Nueva contraseña', pt: 'Nova senha', fr: 'Nouveau mot de passe', it: 'Nuova password', ja: '新しいパスワード' },
  'Please enter your new password below.': { es: 'Introduce tu nueva contraseña a continuación.', pt: 'Digite sua nova senha abaixo.', fr: 'Saisissez votre nouveau mot de passe ci-dessous.', it: 'Inserisci la nuova password qui sotto.', ja: '以下に新しいパスワードを入力してください。' },
  'Check Your Email': { es: 'Revisa tu correo', pt: 'Confira seu e-mail', fr: 'Consultez votre e-mail', it: 'Controlla l’e-mail', ja: 'メールを確認' },
  'Password reset instructions sent': { es: 'Se enviaron las instrucciones para restablecer la contraseña', pt: 'As instruções para redefinir a senha foram enviadas', fr: 'Instructions de réinitialisation envoyées', it: 'Istruzioni per reimpostare la password inviate', ja: 'パスワード再設定の案内を送信しました' },
  'If you registered using your email and password, you will receive a password reset email.': { es: 'Si te registraste con tu correo y contraseña, recibirás un mensaje para restablecerla.', pt: 'Se você se cadastrou com e-mail e senha, receberá uma mensagem para redefini-la.', fr: 'Si vous vous êtes inscrit avec votre e-mail et votre mot de passe, vous recevrez un e-mail de réinitialisation.', it: 'Se ti sei registrato con e-mail e password, riceverai un messaggio per reimpostarla.', ja: 'メールアドレスとパスワードで登録した場合、再設定用のメールが届きます。' },
  'Reset Your Password': { es: 'Restablecer contraseña', pt: 'Redefinir senha', fr: 'Réinitialiser le mot de passe', it: 'Reimposta password', ja: 'パスワードを再設定' },
  'Send reset email': { es: 'Enviar correo de restablecimiento', pt: 'Enviar e-mail para redefinir', fr: 'Envoyer l’e-mail de réinitialisation', it: 'Invia e-mail di reimpostazione', ja: '再設定メールを送信' },
  'Login': { es: 'Iniciar sesión', pt: 'Entrar', fr: 'Connexion', it: 'Accedi', ja: 'ログイン' },
  'Enter the six-digit code from your authenticator app to finish signing in to CraftDesk.': { es: 'Introduce el código de seis dígitos de tu aplicación de autenticación para terminar de iniciar sesión en CraftDesk.', pt: 'Digite o código de seis dígitos do aplicativo autenticador para concluir o acesso ao CraftDesk.', fr: 'Saisissez le code à six chiffres de votre application d’authentification pour terminer la connexion à CraftDesk.', it: 'Inserisci il codice a sei cifre dell’app di autenticazione per completare l’accesso a CraftDesk.', ja: '認証アプリの6桁コードを入力してCraftDeskにログインしてください。' },
  'Loading your security settings…': { es: 'Cargando la configuración de seguridad…', pt: 'Carregando suas configurações de segurança…', fr: 'Chargement de vos paramètres de sécurité…', it: 'Caricamento delle impostazioni di sicurezza…', ja: 'セキュリティ設定を読み込み中…' },
  'Verify and sign in': { es: 'Verificar e iniciar sesión', pt: 'Verificar e entrar', fr: 'Vérifier et se connecter', it: 'Verifica e accedi', ja: '確認してログイン' },
  'Made for the people who make it happen': { es: 'Hecho para quienes hacen que las cosas sucedan', pt: 'Feito para quem faz acontecer', fr: 'Pour celles et ceux qui font avancer les choses', it: 'Per chi fa accadere le cose', ja: '仕事を動かす人のために' },
  'Good work deserves a smoother workday.': { es: 'El buen trabajo merece jornadas más sencillas.', pt: 'Um bom trabalho merece dias mais tranquilos.', fr: 'Le bon travail mérite des journées plus fluides.', it: 'Il buon lavoro merita giornate più semplici.', ja: '良い仕事には、もっとスムーズな一日を。' },
  'Keep your clients, jobs, and follow-ups together—so you can spend more time on the work that matters.': { es: 'Reúne clientes, trabajos y seguimientos para dedicar más tiempo a lo que importa.', pt: 'Reúna clientes, trabalhos e acompanhamentos para dedicar mais tempo ao que importa.', fr: 'Réunissez clients, travaux et suivis pour consacrer plus de temps à l’essentiel.', it: 'Riunisci clienti, lavori e promemoria per dedicare più tempo a ciò che conta.', ja: '顧客、仕事、フォローアップをまとめて、重要な仕事に時間を使いましょう。' },
  'One clear place for the whole job, from first call to final walk-through.': { es: 'Un lugar claro para todo el trabajo, desde la primera llamada hasta la revisión final.', pt: 'Um lugar organizado para todo o trabalho, da primeira ligação à revisão final.', fr: 'Un espace clair pour tout le projet, du premier appel à la visite finale.', it: 'Un unico spazio per tutto il lavoro, dalla prima chiamata al controllo finale.', ja: '最初の電話から最終確認まで、仕事全体を一か所で管理。' },
  'Your business, your clients, all in one calm place.': { es: 'Tu negocio y tus clientes, en un solo lugar sencillo.', pt: 'Seu negócio e seus clientes em um só lugar tranquilo.', fr: 'Votre activité et vos clients, réunis dans un espace serein.', it: 'La tua attività e i tuoi clienti, in un unico spazio ordinato.', ja: 'ビジネスと顧客情報を、落ち着いた一つの場所に。' },
  'Your work, a little more organized.': { es: 'Tu trabajo, un poco más organizado.', pt: 'Seu trabalho, um pouco mais organizado.', fr: 'Votre travail, un peu mieux organisé.', it: 'Il tuo lavoro, un po’ più organizzato.', ja: '仕事を、少しだけ整理整頓。' },
  'Passwords do not match': { es: 'Las contraseñas no coinciden', pt: 'As senhas não coincidem', fr: 'Les mots de passe ne correspondent pas', it: 'Le password non corrispondono', ja: 'パスワードが一致しません' },
  'An error occurred': { es: 'Se produjo un error', pt: 'Ocorreu um erro', fr: 'Une erreur est survenue', it: 'Si è verificato un errore', ja: 'エラーが発生しました' },
  'Turn this off to pause all optional email categories.': { es: 'Desactiva esta opción para pausar todas las categorías de correo opcionales.', pt: 'Desative para pausar todas as categorias opcionais de e-mail.', fr: 'Désactivez cette option pour suspendre toutes les catégories facultatives.', it: 'Disattiva per sospendere tutte le categorie e-mail facoltative.', ja: 'オフにすると、任意のメールカテゴリがすべて一時停止します。' },
  'Creating your account…': { es: 'Creando tu cuenta…', pt: 'Criando sua conta…', fr: 'Création de votre compte…', it: 'Creazione dell’account…', ja: 'アカウントを作成中…' },
  'Signing in…': { es: 'Iniciando sesión…', pt: 'Entrando…', fr: 'Connexion…', it: 'Accesso…', ja: 'ログイン中…' },
  'Light': { es: 'Claro', pt: 'Claro', fr: 'Clair', it: 'Chiaro', ja: 'ライト' },
  'Dark': { es: 'Oscuro', pt: 'Escuro', fr: 'Sombre', it: 'Scuro', ja: 'ダーク' },
  'A warm, bright workspace.': { es: 'Un espacio cálido y luminoso.', pt: 'Um espaço acolhedor e iluminado.', fr: 'Un espace chaleureux et lumineux.', it: 'Uno spazio caldo e luminoso.', ja: '明るく温かみのある表示。' },
  'A calm, low-light workspace.': { es: 'Un espacio tranquilo con poca luz.', pt: 'Um espaço tranquilo com pouca luz.', fr: 'Un espace apaisant avec une faible luminosité.', it: 'Uno spazio rilassante con poca luce.', ja: '落ち着いた暗めの表示。' },
};

type LanguageContextValue = { language: CraftDeskLanguage; setLanguage: (language: CraftDeskLanguage) => void };
const LanguageContext = createContext<LanguageContextValue>({ language: 'en-US', setLanguage: () => {} });

function getSavedLanguage(): CraftDeskLanguage {
  try {
    const preferences = JSON.parse(localStorage.getItem(preferenceKey) || '{}') as { language?: string };
    return languages.includes(preferences.language as CraftDeskLanguage) ? preferences.language as CraftDeskLanguage : 'en-US';
  } catch {
    return 'en-US';
  }
}

function localizedText(source: string, language: CraftDeskLanguage) {
  const value = copy[source]?.[language];
  return value ?? source;
}

const textSources = new WeakMap<Text, string>();
const translatedText = new WeakMap<Text, { value: string; language: CraftDeskLanguage }>();

function translatePage(language: CraftDeskLanguage) {
  document.documentElement.lang = language;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const current = node.nodeValue ?? '';
    const previousTranslation = translatedText.get(node);
    if (previousTranslation?.value === current && previousTranslation.language === language) continue;
    const source = previousTranslation && previousTranslation.value === current
      ? textSources.get(node) ?? current
      : current;
    const trimmed = source.trim();
    textSources.set(node, source);
    if (!trimmed || !copy[trimmed]) continue;
    const translated = source.replace(trimmed, localizedText(trimmed, language));
    translatedText.set(node, { value: translated, language });
    if (current !== translated) node.nodeValue = translated;
  }

  document.querySelectorAll<HTMLElement>('input[placeholder], textarea[placeholder], [aria-label], button[title]').forEach((element) => {
    for (const attribute of ['placeholder', 'aria-label', 'title'] as const) {
      const value = element.getAttribute(attribute);
      if (!value) continue;
      const original = element.getAttribute(`data-craftdesk-${attribute}`) ?? value;
      const translated = localizedText(original, language);
      element.setAttribute(`data-craftdesk-${attribute}`, original);
      if (value !== translated) element.setAttribute(attribute, translated);
    }
  });
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setCurrentLanguage] = useState<CraftDeskLanguage>('en-US');

  const setLanguage = useCallback((nextLanguage: CraftDeskLanguage) => {
    setCurrentLanguage(nextLanguage);
    try {
      const preferences = JSON.parse(localStorage.getItem(preferenceKey) || '{}') as Record<string, unknown>;
      localStorage.setItem(preferenceKey, JSON.stringify({ ...preferences, language: nextLanguage }));
    } catch {
      localStorage.setItem(preferenceKey, JSON.stringify({ language: nextLanguage }));
    }
  }, []);

  useEffect(() => {
    setCurrentLanguage(getSavedLanguage());
    const syncLanguage = (event: StorageEvent) => {
      if (event.key === preferenceKey) setCurrentLanguage(getSavedLanguage());
};
    window.addEventListener('storage', syncLanguage);
    return () => window.removeEventListener('storage', syncLanguage);
  }, []);

  useEffect(() => {
    translatePage(language);
    const observer = new MutationObserver(() => translatePage(language));
    observer.observe(document.body, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [language]);

  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}

export function useCraftDeskLanguage() {
  return useContext(LanguageContext);
}
