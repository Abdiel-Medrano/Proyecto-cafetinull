<?php
/*
 * Copia este archivo como secrets.php.
 * Completa los datos de MySQL y configura un usuario administrador.
 * El archivo secrets.php nunca debe subirse a GitHub.
 */
return [
    'db' => [
        'host' => 'localhost',
        'name' => 'cafetinull_db',
        'user' => 'root',
        'password' => '',
        'charset' => 'utf8mb4',
    ],
    'admin' => [
        'username' => 'admin',
        'password_hash' => 'PEGA_AQUI_EL_HASH_GENERADO',
    ],
];
