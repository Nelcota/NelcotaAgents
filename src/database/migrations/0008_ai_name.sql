-- The reports recognize a failure by its text, so earlier runs take the current wording.
UPDATE "agent_execution" SET "output" = CASE "output"
  WHEN 'Não foi possível obter uma resposta da DeepSeek. Tente novamente.' THEN 'A IA da Nelcota não conseguiu responder. Tente de novo.'
  WHEN 'A DeepSeek demorou para responder. Tente novamente.' THEN 'A IA da Nelcota demorou para responder. Tente de novo.'
  WHEN 'A DeepSeek recusou a chave configurada no servidor.' THEN 'A IA da Nelcota está sem acesso. Avise o administrador.'
  WHEN 'O saldo da conta DeepSeek é insuficiente.' THEN 'O saldo da IA da Nelcota acabou. Avise o administrador.'
  WHEN 'A DeepSeek atingiu o limite de solicitações. Aguarde um pouco.' THEN 'A IA da Nelcota está muito ocupada. Aguarde um pouco.'
  ELSE "output"
END
WHERE "status" = 'failed' AND "output" LIKE '%DeepSeek%';
