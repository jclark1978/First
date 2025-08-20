import pygame
from .components import Ball, Platform, Fan, Goal
from .levels import LEVELS

WIDTH, HEIGHT = 640, 400
FPS = 60


def load_level(index):
    data = LEVELS[index]
    return (
        Ball(data["ball"]),
        Goal(data["goal"]),
        [],
        [],
        data["inventory"].copy(),
        "build",
    )


def run():
    pygame.init()
    screen = pygame.display.set_mode((WIDTH, HEIGHT))
    clock = pygame.time.Clock()

    level_index = 0
    ball, goal, platforms, fans, inventory, state = load_level(level_index)
    current_tool = "platform"

    running = True
    while running:
        dt = clock.tick(FPS) / 1000
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.KEYDOWN:
                if state == "build":
                    if event.key == pygame.K_SPACE:
                        state = "run"
                    elif event.key == pygame.K_1:
                        current_tool = "platform"
                    elif event.key == pygame.K_2:
                        current_tool = "fan"
                elif state == "run" and event.key == pygame.K_r:
                    ball, goal, platforms, fans, inventory, state = load_level(level_index)
            elif event.type == pygame.MOUSEBUTTONDOWN and state == "build":
                if event.button == 1 and inventory.get(current_tool, 0) > 0:
                    pos = event.pos
                    if current_tool == "platform":
                        platforms.append(Platform((pos[0] - 50, pos[1] - 10)))
                    elif current_tool == "fan":
                        fans.append(Fan((pos[0] - 30, pos[1] - 10)))
                    inventory[current_tool] -= 1

        screen.fill((250, 250, 250))
        for p in platforms:
            p.draw(screen)
        for f in fans:
            f.draw(screen)
        goal.draw(screen)
        ball.draw(screen)

        if state == "run":
            ball.update(dt)
            ball.collide_bounds(WIDTH, HEIGHT)
            for p in platforms:
                ball.collide_platform(p)
            for f in fans:
                f.affect(ball)
            if goal.reached(ball):
                level_index += 1
                if level_index >= len(LEVELS):
                    print("You won the game!")
                    running = False
                else:
                    ball, goal, platforms, fans, inventory, state = load_level(level_index)

        font = pygame.font.SysFont(None, 20)
        mode_text = font.render(f"Mode: {state.upper()}", True, (0, 0, 0))
        inv_text = font.render(
            "Inventory: "
            + " ".join(f"{k}:{v}" for k, v in inventory.items()),
            True,
            (0, 0, 0),
        )
        help_text = font.render(
            "1:Platform 2:Fan SPACE:Start R:Reset", True, (0, 0, 0)
        )
        screen.blit(mode_text, (5, 5))
        screen.blit(inv_text, (5, 25))
        screen.blit(help_text, (5, 45))

        pygame.display.flip()

    pygame.quit()


if __name__ == "__main__":
    run()
