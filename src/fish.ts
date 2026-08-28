import { CANVAS_WIDTH, CANVAS_HEIGHT, MAX_FISH_SPEED } from "./constants"
import { Particle } from "./particle"
import { Simulation } from "./simulation"

type Color = {r: number, g: number, b: number, a: number, v: number}

export class Fish {

    posX: number
    posY: number
    velX: number
    velY: number
    sizeX: number
    sizeY: number
    facingLeft: boolean
    hunger: number
    baseColor: Color
    map: number[][]

    constructor(posX: number, posY: number) {
        this.posX = posX
        this.posY = posY
        this.velX = 0
        this.velY = 0
        this.sizeX = 6
        this.sizeY = 3
        this.facingLeft = Math.random() < 0.5
        this.hunger = 10
        this.baseColor = {r: 168, g: 67, b:0, a:255, v: 8}
        this.map = [[0, 1, 1, 2, 0, 2],
                    [3, 4, 1, 1, 1, 0],
                    [0, 3, 1, 2, 0, 2]]
    }

    draw(image: ImageDataArray) {
        const px = Math.floor(this.posX)
        const py = Math.floor(this.posY)

        for (let y = 0; y < this.sizeY; y++) {
            for (let x = 0; x < this.sizeX; x++) {
                const color = this.decodeColor(this.map[y][this.facingLeft ? x : (this.sizeX - 1 - x)])
                if (color.a === 0) continue
                let i = ((py + y) * CANVAS_WIDTH + (px + x)) * 4
                image[i++] = color.r
                image[i++] = color.g
                image[i++] = color.b
                image[i++] = color.a
            }
        }
    }

    decodeColor(val: number): Color {
        const v = this.baseColor.v
        switch (val) {
            case 1: return this.baseColor
            case 2: return {r: this.baseColor.r+v, g: this.baseColor.g+v, b: this.baseColor.b+v, a: 255, v: 0}
            case 3: return {r: this.baseColor.r-v, g: this.baseColor.g-v, b: this.baseColor.b-v, a: 255, v: 0}
            case 4: return {r: 38, g: 38, b:38, a:255, v:0}
            default: return {r: 0, g: 0, b:0, a:0, v:0}
        }
    }

    update(sim: Simulation){
        this.wander()
        this.avoidSolids(sim)
        this.speedLimit()
        this.move()
    }

    wander() {
        this.velX += (Math.random() - 0.5) * 0.1
        this.velY += (Math.random() - 0.5) * 0.1
    }

    avoidSolids(sim: Simulation) {

        const px = Math.floor(this.posX)
        const py = Math.floor(this.posY)
        const lookDist = 3

        // build the leading edge based on velocity direction
        const checkPoints: {x: number, y: number}[] = []

        if (this.velX > 0) {
            // moving right — check right edge
            for (let y = 0; y < this.sizeY; y++)
                checkPoints.push({x: px + this.sizeX, y: py + y})
        } else if (this.velX < 0) {
            // moving left — check left edge
            for (let y = 0; y < this.sizeY; y++)
                checkPoints.push({x: px - 1, y: py + y})
        }

        if (this.velY > 0) {
            // moving down — check bottom edge
            for (let x = 0; x < this.sizeX; x++)
                checkPoints.push({x: px + x, y: py + this.sizeY})
        } else if (this.velY < 0) {
            // moving up — check top edge
            for (let x = 0; x < this.sizeX; x++)
                checkPoints.push({x: px + x, y: py - 1})
        }

        for (const point of checkPoints) {
            for (let d = 1; d <= lookDist; d++) {
                const cx = point.x + Math.round(this.velX * d)
                const cy = point.y + Math.round(this.velY * d)

                if (!sim.isWithinBounds(cx, cy)) {
                    if (cx < 0 || cx >= CANVAS_WIDTH)  this.velX *= -0.8
                    if (cy < 0 || cy >= CANVAS_HEIGHT) this.velY *= -0.8
                    break
                }

                if (sim.grid[cy][cx].isSolid() || sim.grid[cy][cx].isEmpty())  {
                    // push away from solid
                    this.velX += (px - cx) * 0.05
                    this.velY += (py - cy) * 0.05
                    break
                }
            }
        }
    }

    speedLimit() {
        const speed = Math.sqrt(this.velX * this.velX + this.velY * this.velY)
        if (speed > MAX_FISH_SPEED) {
            this.velX = (this.velX / speed) * MAX_FISH_SPEED
            this.velY = (this.velY / speed) * MAX_FISH_SPEED
        }
    }

    move() {
        this.facingLeft = this.velX < 0
        this.posX += this.velX
        this.posY += this.velY
        this.posX = Math.max(0, Math.min(CANVAS_WIDTH - this.sizeX, this.posX))
        this.posY = Math.max(0, Math.min(CANVAS_HEIGHT - this.sizeY, this.posY))
    }
}