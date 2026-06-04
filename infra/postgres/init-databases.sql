CREATE DATABASE benchmark_node;
CREATE DATABASE benchmark_bun;
CREATE DATABASE benchmark_go;
CREATE DATABASE benchmark_rust;
CREATE DATABASE benchmark_java;

GRANT ALL PRIVILEGES ON DATABASE benchmark_node TO benchmark;
GRANT ALL PRIVILEGES ON DATABASE benchmark_bun TO benchmark;
GRANT ALL PRIVILEGES ON DATABASE benchmark_go TO benchmark;
GRANT ALL PRIVILEGES ON DATABASE benchmark_rust TO benchmark;
GRANT ALL PRIVILEGES ON DATABASE benchmark_java TO benchmark;
