CREATE DATABASE IF NOT EXISTS g_palermo_obra
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE g_palermo_obra;

CREATE TABLE IF NOT EXISTS app_state (
  id INT PRIMARY KEY DEFAULT 1,
  payload JSON NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT IGNORE INTO app_state (id, payload)
VALUES (
  1,
  JSON_OBJECT(
    'empreiteiros', JSON_ARRAY(
      JSON_OBJECT(
        'id', 'emp-1',
        'nome', 'Pinturas Paulista Ltda',
        'telefone', '(11) 98888-1111',
        'banco', JSON_OBJECT(
          'tipo', 'pix',
          'chavePix', '11.222.333/0001-44',
          'tipoConta', 'Conta Corrente',
          'bancoNome', '',
          'agencia', '',
          'conta', ''
        ),
        'criadoPor', 'Supervisor 01'
      )
    ),
    'obras', JSON_ARRAY(),
    'medicoes', JSON_ARRAY(),
    'agendas', JSON_ARRAY()
  )
);
