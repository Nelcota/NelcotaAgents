\getenv app_password APP_DB_PASSWORD
\getenv test_password TEST_DB_PASSWORD

CREATE ROLE agents LOGIN PASSWORD :'app_password';
CREATE ROLE agents_test LOGIN PASSWORD :'test_password';
CREATE DATABASE agents OWNER agents;
CREATE DATABASE agents_test OWNER agents_test;
REVOKE CONNECT ON DATABASE agents FROM PUBLIC;
REVOKE CONNECT ON DATABASE agents_test FROM PUBLIC;
