import { PersonAddAltRounded } from "@mui/icons-material";
import { Box, Button, Chip, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { requireAdminActor } from "@/lib/current-actor";
import { db } from "@/lib/db";
import { listUsers } from "@/services/users";
import { createUserAction, toggleUserAction } from "../actions";

export default async function UsersPage() {
  const actor = await requireAdminActor();
  const users = await listUsers(db, actor);
  return <Stack spacing={3}>
    <Box><Typography component="h1" variant="h3" sx={{ fontWeight: 800 }}>Usuários</Typography><Typography color="text.secondary">Gerencie quem pode acessar a plataforma.</Typography></Box>
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Novo usuário</Typography>
      <Stack component="form" action={createUserAction} direction={{ xs: "column", md: "row" }} spacing={2}>
        <TextField name="name" label="Nome" required size="small" />
        <TextField name="email" label="E-mail" type="email" required size="small" sx={{ flex: 1 }} />
        <TextField name="password" label="Senha inicial" type="password" required size="small" helperText="Mínimo de 12 caracteres" />
        <TextField name="role" label="Perfil" select defaultValue="USER" size="small" sx={{ minWidth: 130 }}><MenuItem value="USER">Usuário</MenuItem><MenuItem value="ADMIN">Admin</MenuItem></TextField>
        <Button type="submit" variant="contained" startIcon={<PersonAddAltRounded />}>Criar usuário</Button>
      </Stack>
    </Paper>
    <Stack spacing={1.5}>{users.map(user => <Paper key={user.id} variant="outlined" sx={{ p: 2.5 }}><Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}><Box><Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><Typography sx={{ fontWeight: 800 }}>{user.name}</Typography><Chip size="small" label={user.role} color={user.role === "ADMIN" ? "primary" : "default"}/><Chip size="small" label={user.active ? "Ativo" : "Inativo"} color={user.active ? "success" : "default"}/></Stack><Typography color="text.secondary">{user.email}</Typography></Box><form action={toggleUserAction}><input type="hidden" name="id" value={user.id}/><input type="hidden" name="active" value={String(!user.active)}/><Button type="submit" disabled={user.id === actor.id}>{user.active ? "Desativar" : "Ativar"}</Button></form></Stack></Paper>)}</Stack>
  </Stack>;
}
